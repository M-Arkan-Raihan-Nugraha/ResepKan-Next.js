import { createHash } from "crypto";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { ingredients } from "@/db/schema";
import { readJson } from "@/lib/api";
import { buildRecipePrompt } from "@/lib/ai/prompt";
import { generateRecipeJSON } from "@/lib/ai/provider";
import { RECIPE_CATEGORIES, validateRecipePayload } from "@/lib/ai/schema";
import type { GenerateInput, GeneratePreferences } from "@/lib/ai/types";
import { REGIONS } from "@/lib/constants";
import {
  checkGlobalDailyCap,
  checkGuestQuota,
  consumeUserQuota,
  isUnlimitedQuotaUser,
  nextResetAt,
  recordGuestGeneration,
  refundUserQuota,
} from "@/lib/quota";
import { getViewer } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";
import { signGenerationToken } from "@/lib/generation-token";
import { getIngredientNames } from "@/lib/data/store";
import { logError } from "@/lib/logger";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type GenerateBody = {
  ingredientIds?: unknown;
  includeStaples?: unknown;
  preferences?: unknown;
};

const EQUIPMENT = ["wajan", "rice cooker", "panci"] as const;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function apiError(code: string, status: number, message: string, extra: Record<string, unknown> = {}): Response {
  return Response.json({ error: { code, message, ...extra } }, { status });
}

/**
 * Hanya izinkan kunci yang diketahui dari preferences. Kunci asing dibuang
 * untuk mencegah injection/pollution payload ke AI prompt.
 */
function sanitizePreferences(value: unknown): GeneratePreferences {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const v = value as Record<string, unknown>;
  // Hanya kunci yang diizinkan yang diteruskan ke prompt AI.
  const allowedKeys = [
    "spice",
    "max_minutes",
    "servings",
    "difficulty",
    "style",
    "category",
    "equipment",
    "region",
  ] as const;
  const spice = v.spice === "mild" || v.spice === "medium" || v.spice === "hot" ? v.spice : undefined;
  const maxMinutes =
    v.max_minutes === 15 || v.max_minutes === 30 || v.max_minutes === 60 ? v.max_minutes : undefined;
  const servings =
    typeof v.servings === "number" && Number.isInteger(v.servings) && v.servings >= 1 && v.servings <= 8
      ? v.servings
      : undefined;
  const difficulty =
    v.difficulty === "Mudah" || v.difficulty === "Sedang" || v.difficulty === "Sulit"
      ? v.difficulty
      : undefined;
  const style = v.style === "hemat" || v.style === "protein" || v.style === "bebas" ? v.style : undefined;
  const category =
    typeof v.category === "string" &&
    (RECIPE_CATEGORIES as readonly string[]).includes(v.category)
      ? v.category
      : undefined;
  const equipment =
    typeof v.equipment === "string" && EQUIPMENT.some((item) => item === v.equipment)
      ? v.equipment
      : undefined;
  const region =
    typeof v.region === "string" && (REGIONS as readonly string[]).includes(v.region)
      ? v.region
      : undefined;
  void allowedKeys; // referenced to satisfy linter
  return { spice, max_minutes: maxMinutes, servings, difficulty, style, category, equipment, region };
}

function hashIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  return createHash("sha256").update(ip).digest("hex");
}

export async function POST(request: Request): Promise<Response> {
  // Guard: database wajib ada untuk fitur generate.
  if (!process.env.DATABASE_URL) {
    return apiError("MISSING_DB", 503, "Layanan database belum dikonfigurasi.");
  }

  const body = await readJson<GenerateBody>(request);
  if (!body) return apiError("INVALID_BODY", 400, "Body JSON tidak valid.");

  const rawIds = body.ingredientIds;
  if (
    !Array.isArray(rawIds) ||
    !rawIds.every((id): id is string => typeof id === "string" && UUID_PATTERN.test(id))
  ) {
    return apiError("INVALID_BODY", 400, "Format bahan tidak valid.");
  }
  const uniqueIds = Array.from(new Set(rawIds));
  if (uniqueIds.length < 1 || uniqueIds.length > 20) {
    return apiError("INVALID_BODY", 400, "Pilih 1–20 bahan.");
  }

  const includeStaples = body.includeStaples !== false;
  const preferences = sanitizePreferences(body.preferences);

  const selectedRows = await db
    .select({ id: ingredients.id, name: ingredients.name, isStaple: ingredients.isStaple })
    .from(ingredients)
    .where(inArray(ingredients.id, uniqueIds));
  if (selectedRows.length !== uniqueIds.length) {
    return apiError("UNKNOWN_INGREDIENT", 400, "Ada bahan yang tidak dikenal.");
  }

  const stapleRows = includeStaples
    ? await db.select({ name: ingredients.name }).from(ingredients).where(eq(ingredients.isStaple, true))
    : [];

  const selectedNames = new Set(selectedRows.map((row) => row.name.toLowerCase()));
  const stapleNames = new Set(stapleRows.map((row) => row.name.toLowerCase()));
  const catalogNames = new Set(
    (await getIngredientNames()).map((name) => name.toLowerCase()),
  );
  const promptHash = createHash("sha256")
    .update(JSON.stringify({ ids: uniqueIds.slice().sort(), includeStaples, preferences }))
    .digest("hex");

  const viewer = await getViewer();
  const ipHash = hashIp(request);

  // Rate limit endpoint termahal: 10/menit per user/perangkat dan per IP.
  for (const key of [`generate:${viewer.id}`, `generate-ip:${ipHash}`]) {
    const rl = rateLimit(key, { limit: 10, windowMs: 60_000 });
    if (!rl.allowed) {
      return apiError("RATE_LIMITED", 429, "Terlalu banyak permintaan. Coba lagi nanti.", {
        resetAt: new Date(rl.resetAt).toISOString(),
      });
    }
  }

  // Rem biaya global: berhenti sebelum kuota user terpotong.
  const globalCap = await checkGlobalDailyCap();
  if (!globalCap.allowed) {
    return apiError(
      "GLOBAL_CAP_EXCEEDED",
      429,
      "Kuota generate hari ini sudah penuh. Coba lagi besok, atau jelajahi katalog resep.",
      { remaining: 0, resetAt: nextResetAt() },
    );
  }

  let remaining = 0;
  let quotaConsumed = false;

  if (viewer.isAuthenticated) {
    if (isUnlimitedQuotaUser(viewer.email)) {
      remaining = 999;
    } else {
      const quota = await consumeUserQuota(viewer.id);
      if (!quota.allowed) {
        return apiError("QUOTA_EXCEEDED", 429, "Kuota harian habis.", {
          remaining: 0,
          resetAt: quota.resetAt,
        });
      }
      remaining = quota.remaining;
      quotaConsumed = true;
    }
  } else {
    const guest = await checkGuestQuota(viewer.id, ipHash);
    if (!guest.allowed) {
      if (guest.reason === "LOGIN_REQUIRED") {
        return apiError("LOGIN_REQUIRED", 401, "Masuk untuk generate lagi.", {
          loginRequiredForNext: true,
        });
      }
      return apiError("QUOTA_EXCEEDED", 429, "Batas tamu tercapai.", {
        remaining: 0,
        resetAt: nextResetAt(),
      });
    }
  }

  const input: GenerateInput = {
    ingredients: selectedRows,
    includeStaples,
    staples: stapleRows.map((row) => row.name),
    preferences,
  };

  // Anggaran waktu total di bawah maxDuration (60 dtk) agar refund kuota
  // selalu sempat jalan; retry/fallback berbagi anggaran yang sama.
  const deadline = Date.now() + 50_000;

  try {
    let retryHint: string | undefined;
    let finalModel = "";
    let tokensIn = 0;
    let tokensOut = 0;
    let validData: ReturnType<typeof validateRecipePayload> | null = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const prompt = buildRecipePrompt(input, retryHint);
      const generated = await generateRecipeJSON(prompt, input, deadline);
      const { raw, model } = generated;
      finalModel = model;
      tokensIn += generated.tokensIn ?? 0;
      tokensOut += generated.tokensOut ?? 0;

      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        if (attempt === 0) {
          retryHint = "Output sebelumnya bukan JSON valid.";
          continue;
        }
        throw new Error("Output AI bukan JSON valid.");
      }

      const validation = validateRecipePayload(parsed, { selected: selectedNames, staples: stapleNames, catalog: catalogNames });
      if (validation.ok) {
        validData = validation;
        break;
      }
      retryHint = validation.error;
      validData = validation;
      if (deadline - Date.now() < 5_000) break;
    }

    if (!validData || !validData.ok) {
      if (quotaConsumed) await refundUserQuota(viewer.id);
      return apiError("INVALID_AI_OUTPUT", 422, validData && !validData.ok ? validData.error : "Output AI tidak valid.");
    }
    const validation = validData;
    const model = finalModel;

    if (!viewer.isAuthenticated) {
      const generationId = await recordGuestGeneration({
        deviceId: viewer.id,
        ipHash,
        payload: {
          recipe: validation.data,
          model,
          tokensIn: tokensIn || undefined,
          tokensOut: tokensOut || undefined,
          promptHash,
        },
      });
      if (!generationId) {
        return apiError("LOGIN_REQUIRED", 401, "Kamu sudah pernah generate. Masuk untuk lanjut.", {
          loginRequiredForNext: true,
        });
      }
      return Response.json({
        recipe: validation.data,
        generationId,
        remaining: 0,
        loginRequiredForNext: true,
        model,
      });
    }

    return Response.json({
      recipe: validation.data,
      generationId: null,
      generationToken: signGenerationToken(validation.data, model, viewer.id, {
        tokensIn: tokensIn || undefined,
        tokensOut: tokensOut || undefined,
        promptHash,
      }),
      remaining,
      loginRequiredForNext: false,
      model,
    });
  } catch (error) {
    if (quotaConsumed) await refundUserQuota(viewer.id);
    await logError("api/generate-recipe", error);
    return apiError("AI_FAILED", 502, "Gagal menyusun resep. Coba lagi.");
  }
}
