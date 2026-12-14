import type { MetadataRoute } from "next";
import { listPublicRecipeSlugs } from "@/lib/data/store";
import { getSiteUrl } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl().replace(/\/+$/, "");
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/explore`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/generate`, changeFrequency: "weekly", priority: 0.8 },
  ];

  try {
    const recipes = await listPublicRecipeSlugs(5000);
    return [
      ...staticPages,
      ...recipes.map((recipe) => ({
        url: `${base}/recipes/${recipe.slug}`,
        lastModified: recipe.createdAt,
        changeFrequency: "monthly" as const,
        priority: 0.7,
      })),
    ];
  } catch {
    // Sitemap statis tetap berguna walau database sedang bermasalah.
    return staticPages;
  }
}
