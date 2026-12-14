import type { NextRequest } from "next/server";
import { getFavoriteIds, setFavorite } from "@/lib/data/store";
import { getViewer } from "@/lib/session";
import { cleanString, jsonError, jsonOk, readJson } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { logError } from "@/lib/logger";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET() {
  try {
    const viewer = await getViewer();
    const ids = await getFavoriteIds(viewer.id);
    return jsonOk({ count: ids.length, data: ids });
  } catch (error) {
    await logError("api/favorites:GET", error);
    return jsonError("Gagal memuat favorit.", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const viewer = await getViewer();

    // Rate limit: maks 60 toggle favorit per menit per user/perangkat.
    const rl = rateLimit(`fav:${viewer.id}`, { limit: 60, windowMs: 60_000 });
    if (!rl.allowed) {
      return jsonError("Terlalu banyak permintaan. Coba lagi nanti.", 429);
    }

    const payload = await readJson<{ recipeId?: string; favorite?: boolean }>(request);
    const recipeId = cleanString(payload?.recipeId, 64);
    if (!UUID.test(recipeId)) return jsonError("recipeId tidak valid.", 422);

    const favorite = await setFavorite(viewer.id, recipeId, payload?.favorite !== false);
    if (favorite === null) return jsonError("Resep tidak ditemukan.", 404);
    return jsonOk({ favorite });
  } catch (error) {
    await logError("api/favorites:POST", error);
    return jsonError("Gagal memperbarui favorit.", 500);
  }
}
