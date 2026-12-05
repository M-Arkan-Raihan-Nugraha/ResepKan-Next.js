import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CookingMode } from "@/components/cooking-mode";
import { getRecipeBySlug } from "@/lib/data/store";
import { getViewer } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cooking Mode",
  description: "Masak langkah demi langkah dengan tampilan fokus.",
};

type Params = Promise<{ slug: string }>;

export default async function CookPage({ params }: { params: Params }) {
  const { slug } = await params;
  const viewer = await getViewer();
  if (!viewer.isAuthenticated) {
    redirect(`/login?next=${encodeURIComponent(`/collections/${slug}/cook`)}`);
  }

  const recipe = await getRecipeBySlug(slug, viewer.id);
  if (!recipe || recipe.userId !== viewer.id || recipe.sourceType !== "ai_saved") {
    notFound();
  }

  return <CookingMode recipe={recipe} />;
}
