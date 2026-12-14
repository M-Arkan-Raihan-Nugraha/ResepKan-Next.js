import type { NextRequest } from "next/server";
import type { RecipeFilters } from "@/lib/types";
import { countRecipes, listRecipes } from "@/lib/data/store";
import { jsonError, jsonOk, toNumber } from "@/lib/api";
import { logError } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const rawSpice = params.get("pedas") ?? params.get("spice") ?? undefined;
    const spice: RecipeFilters["spice"] =
      rawSpice === "mild" || rawSpice === "medium" || rawSpice === "hot" ? rawSpice : undefined;
    const filters = {
      q: params.get("q") ?? undefined,
      category: params.get("kategori") ?? params.get("category") ?? undefined,
      region: params.get("daerah") ?? params.get("region") ?? undefined,
      difficulty: params.get("kesulitan") ?? params.get("difficulty") ?? undefined,
      maxMinutes: toNumber(params.get("maks") ?? params.get("maxMinutes")),
      equipment: params.get("alat") ?? params.get("equipment") ?? undefined,
      spice,
    };

    const limit = Math.min(Math.max(toNumber(params.get("limit"), 24) ?? 24, 1), 48);
    const page = Math.max(toNumber(params.get("page"), 1) ?? 1, 1);
    const offset = (page - 1) * limit;

    const [data, total] = await Promise.all([
      listRecipes({ ...filters, limit, offset }),
      countRecipes(filters),
    ]);

    return jsonOk(
      { count: data.length, total, page, limit, data },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } },
    );
  } catch (error) {
    await logError("api/recipes", error);
    return jsonError("Gagal memuat resep.", 500);
  }
}
