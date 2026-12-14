import { randomUUID } from "crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  guestGenerations,
  ingredients,
  recipeIngredients,
  recipeSteps,
  recipes,
  type GuestGenerationRow,
} from "@/db/schema";
import { readJson } from "@/lib/api";
import { validateRecipePayload } from "@/lib/ai/schema";
import type { RecipeAI } from "@/lib/ai/types";
import { getDeviceId, getViewer } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";
import { verifyGenerationToken } from "@/lib/generation-token";
import { logError } from "@/lib/logger";

export const dynamic = "force-dynamic";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type SaveBody = { generationId?: unknown; generationToken?: unknown };

class SaveError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/[\s_]+/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 60) || "resep-ai"
  );
}

function errorResponse(error: unknown): Response {
  if (error instanceof SaveError) {
    return Response.json(
      { error: { code: error.code, message: error.message } },
      { status: error.status },
    );
  }
  void logError("api/recipes/save", error);
  return Response.json(
    { error: { code: "SAVE_FAILED", message: "Gagal menyimpan resep. Coba lagi." } },
    { status: 500 },
  );
}

export async function POST(request: Request): Promise<Response> {
  // Guard: database wajib ada untuk menyimpan resep.
  if (!process.env.DATABASE_URL) {
    return Response.json(
      { error: { code: "MISSING_DB", message: "Layanan database belum dikonfigurasi." } },
      { status: 503 },
    );
  }
  try {
    const viewer = await getViewer();
    if (!viewer.isAuthenticated) {
      return Response.json(
        { error: { code: "UNAUTHORIZED", message: "Masuk dulu untuk menyimpan resep." } },
        { status: 401 },
      );
    }

    // Rate limit: maks 20 save per menit per user untuk mencegah abuse.
    const rl = rateLimit(`save:${viewer.id}`, { limit: 20, windowMs: 60_000 });
    if (!rl.allowed) {
      return Response.json(
        { error: { code: "RATE_LIMITED", message: "Terlalu banyak permintaan. Coba lagi nanti." } },
        { status: 429, headers: { "Retry-After": String(Math.ceil((rl.resetAt - Date.now()) / 1000)) } },
      );
    }

    const body = await readJson<SaveBody>(request);
    const generationId = typeof body?.generationId === "string" ? body.generationId : "";
    // Hanya resep yang ditandatangani server saat generate yang boleh
    // disimpan; payload resep mentah dari client ditolak agar kuota
    // generate tidak bisa dilewati.
    const tokenPayload = generationId
      ? null
      : verifyGenerationToken(body?.generationToken, viewer.id);

    if (generationId && !UUID_PATTERN.test(generationId)) {
      return Response.json(
        { error: { code: "INVALID_BODY", message: "generationId tidak valid." } },
        { status: 400 },
      );
    }
    if (!generationId && !tokenPayload) {
      return Response.json(
        {
          error: {
            code: "INVALID_GENERATION",
            message: "Hasil generate tidak valid atau sudah kedaluwarsa. Generate ulang resepnya.",
          },
        },
        { status: 400 },
      );
    }

    const deviceId = generationId ? await getDeviceId() : "";

    // Nama bahan katalog dipakai untuk memetakan output AI ke ingredient_id.
    const allIngredients = await db
      .select({ id: ingredients.id, name: ingredients.name, isStaple: ingredients.isStaple })
      .from(ingredients);
    const byName = new Map(allIngredients.map((item) => [item.name.toLowerCase(), item]));
    const allowed = {
      selected: new Set(allIngredients.map((item) => item.name.toLowerCase())),
      staples: new Set(
        allIngredients.filter((item) => item.isStaple).map((item) => item.name.toLowerCase()),
      ),
    };

    const created = await db.transaction(async (tx) => {
      let generation: GuestGenerationRow | null = null;
      let payload: unknown = tokenPayload?.recipe;
      let audit: { model?: string; tokensIn?: number; tokensOut?: number; promptHash?: string } = {
        model: tokenPayload?.model,
        tokensIn: tokenPayload?.tokensIn,
        tokensOut: tokenPayload?.tokensOut,
        promptHash: tokenPayload?.promptHash,
      };

      if (generationId) {
        // Kunci row supaya dua request paralel tidak bisa mengklaim generation yang sama.
        const [row] = await tx
          .select()
          .from(guestGenerations)
          .where(
            and(
              eq(guestGenerations.id, generationId),
              eq(guestGenerations.deviceId, deviceId),
              eq(guestGenerations.consumed, false),
            ),
          )
          .limit(1)
          .for("update");

        if (!row) {
          throw new SaveError(404, "GENERATION_NOT_FOUND", "Hasil generate tidak ditemukan.");
        }
        if (row.expiresAt.getTime() < Date.now()) {
          throw new SaveError(410, "GENERATION_EXPIRED", "Hasil generate sudah kedaluwarsa.");
        }

        generation = row;
        // Payload lama berbentuk resep langsung; payload baru membungkus
        // resep + data audit (model/token/prompt hash).
        const stored = row.payload as { recipe?: unknown } & typeof audit;
        if (stored && typeof stored === "object" && "recipe" in stored) {
          payload = stored.recipe;
          audit = {
            model: stored.model,
            tokensIn: stored.tokensIn,
            tokensOut: stored.tokensOut,
            promptHash: stored.promptHash,
          };
        } else {
          payload = row.payload;
        }
      }

      const validation = validateRecipePayload(payload, allowed);
      if (!validation.ok) {
        throw new SaveError(422, "INVALID_AI_OUTPUT", validation.error);
      }
      const data: RecipeAI = validation.data;

      const resolved: Array<{ ingredientId: string; amount: string }> = [];
      const seen = new Set<string>();
      for (const line of data.ingredients) {
        const found = byName.get(line.name.toLowerCase());
        if (!found || seen.has(found.id)) continue;
        seen.add(found.id);
        resolved.push({ ingredientId: found.id, amount: line.amount || "secukupnya" });
      }
      if (resolved.length === 0) {
        throw new SaveError(422, "INVALID_AI_OUTPUT", "Bahan AI tidak cocok dengan katalog.");
      }

      const slug = `${slugify(data.title)}-${(generation?.id ?? tokenPayload?.jti ?? randomUUID()).slice(0, 8)}`;
      const [existingRecipe] = await tx
        .select({ id: recipes.id, slug: recipes.slug })
        .from(recipes)
        .where(and(eq(recipes.slug, slug), eq(recipes.userId, viewer.id)))
        .limit(1);
      if (existingRecipe) return existingRecipe;

      const [recipe] = await tx
        .insert(recipes)
        .values({
          slug,
          title: data.title,
          description: data.summary,
          region: "Nusantara",
          category: data.category,
          difficulty: data.difficulty,
          prepMinutes: 0,
          cookMinutes: data.cook_time_minutes,
          servings: data.servings,
          equipment: ["wajan"],
          sourceType: "ai_saved",
          sourceName: "ResepKan AI",
          sourceUrl: null,
          isPublic: false,
          isPublished: false,
          userId: viewer.id,
          aiPayload: data,
          model: audit.model ?? null,
          tokensIn: audit.tokensIn ?? null,
          tokensOut: audit.tokensOut ?? null,
          promptHash: audit.promptHash ?? null,
        })
        .returning({ id: recipes.id, slug: recipes.slug });

      await tx.insert(recipeIngredients).values(
        resolved.map((line) => ({
          recipeId: recipe.id,
          ingredientId: line.ingredientId,
          amount: line.amount,
          unit: "",
          isOptional: false,
          note: "AI",
        })),
      );

      await tx.insert(recipeSteps).values(
        data.steps.map((step) => ({
          recipeId: recipe.id,
          stepNumber: step.step,
          instruction: step.instruction,
        })),
      );

      if (generation) {
        const claimed = await tx
          .update(guestGenerations)
          .set({ consumed: true, claimedBy: viewer.id })
          .where(
            and(
              eq(guestGenerations.id, generation.id),
              eq(guestGenerations.consumed, false),
            ),
          )
          .returning({ id: guestGenerations.id });

        if (claimed.length === 0) {
          throw new SaveError(409, "ALREADY_SAVED", "Hasil generate sudah disimpan.");
        }
      }

      return recipe;
    });

    return Response.json({ id: created.id, slug: created.slug });
  } catch (error) {
    return errorResponse(error);
  }
}
