import { getRecipeBySlug, getRelatedRecipes } from "@/lib/data/store";
import { getViewer } from "@/lib/session";
import { jsonError, jsonOk } from "@/lib/api";
import { logError } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const viewer = await getViewer();
    const recipe = await getRecipeBySlug(slug, viewer.id);
    if (!recipe) return jsonError("Resep tidak ditemukan.", 404);
    const related = await getRelatedRecipes(recipe, 3);
    return jsonOk({ data: recipe, related });
  } catch (error) {
    await logError("api/recipes/:slug", error);
    return jsonError("Gagal memuat detail resep.", 500);
  }
}
