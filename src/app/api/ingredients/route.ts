import type { NextRequest } from "next/server";
import { getPopularIngredients, searchIngredients } from "@/lib/data/store";
import { jsonError, jsonOk } from "@/lib/api";
import { logError } from "@/lib/logger";

export const dynamic = "force-dynamic";

/**
 * GET /api/ingredients?q=bawang&limit=12
 * Tanpa `q` mengembalikan bahan populer (bukan seluruh 3.000+ bahan).
 */
export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const query = (params.get("q") ?? "").trim();
    const parsed = Number(params.get("limit") ?? 12);
    const limit = Math.min(Math.max(Number.isFinite(parsed) ? parsed : 12, 1), 50);

    const data = query ? await searchIngredients(query, limit) : await getPopularIngredients(limit);
    return jsonOk(
      { count: data.length, query, data },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } },
    );
  } catch (error) {
    await logError("api/ingredients", error);
    return jsonError("Gagal memuat daftar bahan.", 500);
  }
}
