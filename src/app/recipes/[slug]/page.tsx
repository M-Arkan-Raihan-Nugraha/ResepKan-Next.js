import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FavoriteButton } from "@/components/favorite-button";
import { IngredientChecklist } from "@/components/ingredient-checklist";
import { RecipeCard } from "@/components/recipe-card";
import { ShareButton } from "@/components/share-button";
import { SectionHeading } from "@/components/ui";
import {
  ArrowLeftIcon,
  ClockIcon,
  FlameIcon,
  LeafIcon,
  MapPinIcon,
  PotIcon,
  SparkIcon,
  UsersIcon,
} from "@/components/icons";
import { getFavoriteIds, getRecipeBySlug, getRelatedRecipes } from "@/lib/data/store";
import { getViewer } from "@/lib/session";
import { difficultyTone, formatMinutes } from "@/lib/format";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const viewer = await getViewer();
  const recipe = await getRecipeBySlug(slug, viewer.id);
  if (!recipe) return { title: "Resep tidak ditemukan" };
  return {
    title: recipe.title,
    description: recipe.description,
    openGraph: {
      title: `${recipe.title}  -  ResepKan`,
      description: recipe.description,
      images: recipe.imageUrl ? [{ url: recipe.imageUrl }] : undefined,
    },
  };
}

export default async function RecipeDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  const viewer = await getViewer();
  const recipe = await getRecipeBySlug(slug, viewer.id);
  if (!recipe) notFound();

  const [favoriteIds, related] = await Promise.all([
    getFavoriteIds(viewer.id),
    getRelatedRecipes(recipe, 3),
  ]);

  const required = recipe.ingredients.filter((line) => !line.isOptional);
  const optional = recipe.ingredients.filter((line) => line.isOptional);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: recipe.title,
    description: recipe.description,
    recipeCuisine: "Indonesian",
    recipeCategory: recipe.category,
    recipeYield: `${recipe.servings} porsi`,
    totalTime: `PT${recipe.totalMinutes}M`,
    prepTime: `PT${recipe.prepMinutes}M`,
    cookTime: `PT${recipe.cookMinutes}M`,
    image: recipe.imageUrl ? [recipe.imageUrl] : undefined,
    recipeIngredient: recipe.ingredients.map((line) => `${line.amount} ${line.unit} ${line.name}`),
    recipeInstructions: recipe.steps.map((step) => ({ "@type": "HowToStep", text: step.instruction })),
  };

  const jsonLdHtml = JSON.stringify(jsonLd).replace(/</g, "\\u003c");

  return (
    <article className="space-y-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml }} />

      <div className="flex items-center justify-between">
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-700 hover:text-clay-600"
        >
          <ArrowLeftIcon className="h-4 w-4" /> Semua resep
        </Link>
        <div className="hidden sm:block">
          <ShareButton title={recipe.title} text={recipe.description} />
        </div>
      </div>

      <header className="space-y-4">
        <div className="relative overflow-hidden rounded-[2rem] border border-cream-200 bg-cream-200 shadow-card">
          {recipe.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={recipe.imageUrl}
              alt={recipe.title}
              className="h-[240px] w-full object-cover sm:h-[340px] lg:h-[400px]"
            />
          ) : (
            <div className="grid h-[240px] w-full place-items-center font-display text-4xl text-forest-500">
              {recipe.title}
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-forest-900/75 via-forest-900/10 to-transparent" />
          <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
            <div className="text-cream-50">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-saffron-400 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-forest-900">
                  {recipe.category}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold backdrop-blur">
                  <MapPinIcon className="h-3 w-3" /> {recipe.region}
                </span>
                <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold backdrop-blur">
                  {recipe.difficulty}
                </span>
              </div>
              <h1 className="mt-2 max-w-xl font-display text-[clamp(1.7rem,4.5vw,2.6rem)] font-semibold leading-[1.08]">
                {recipe.title}
              </h1>
            </div>
            <FavoriteButton
              recipeId={recipe.id}
              initialFavorite={favoriteIds.includes(recipe.id)}
              className="mb-1 shrink-0"
            />
          </div>
        </div>

        {recipe.imageKind === "dish" && recipe.imageSourceUrl && (
          <p className="text-[10px] leading-relaxed text-stone-400">
            Foto ilustrasi hidangan: {recipe.imageCredit} ({recipe.imageLicense}) -{" "}
            <a
              href={recipe.imageSourceUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="underline decoration-cream-300 underline-offset-2 hover:text-forest-700"
            >
              Wikimedia Commons
            </a>
            . Foto mewakili jenis masakan, bukan resep spesifik ini.
          </p>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <p className="max-w-2xl text-sm leading-relaxed text-stone-600">{recipe.description}</p>
          <div className="flex shrink-0 flex-wrap gap-2 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cream-200 bg-white px-3 py-1.5 text-forest-700">
              <ClockIcon className="h-3.5 w-3.5 text-clay-500" /> {formatMinutes(recipe.totalMinutes)}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cream-200 bg-white px-3 py-1.5 text-forest-700">
              <UsersIcon className="h-3.5 w-3.5 text-clay-500" /> {recipe.servings} porsi
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 ring-1 ${difficultyTone(recipe.difficulty)}`}
            >
              <FlameIcon className="h-3.5 w-3.5" /> {recipe.difficulty}
            </span>
          </div>
        </div>

        {recipe.sourceName && (
          <p className="text-[11px] text-stone-400">
            Sumber:{" "}
            {recipe.sourceUrl ? (
              <a
                href={recipe.sourceUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="font-semibold text-forest-700 underline decoration-cream-300 underline-offset-2"
              >
                {recipe.sourceName}
              </a>
            ) : (
              <span className="font-semibold text-forest-700">{recipe.sourceName}</span>
            )}
            <span className="ml-1">
              {recipe.sourceType === "ai_saved"
                ? "- resep AI yang kamu simpan."
                : "- katalog resmi, bukan resep kiriman pengguna."}
            </span>
          </p>
        )}
      </header>

      <div className="grid gap-5 lg:grid-cols-[1fr_330px] lg:items-start">
        <div className="space-y-5">
          <IngredientChecklist ingredients={recipe.ingredients} servings={recipe.servings} />

          <section className="card overflow-hidden" aria-labelledby="langkah-heading">
            <div className="flex items-center justify-between border-b border-cream-200 px-4 py-3.5 sm:px-5">
              <div>
                <h2 id="langkah-heading" className="font-display text-lg text-forest-900">
                  Langkah memasak
                </h2>
                <p className="text-[11px] text-stone-500">
                  {recipe.steps.length} langkah  -  {formatMinutes(recipe.cookMinutes)} memasak
                </p>
              </div>
              <PotIcon className="h-6 w-6 text-forest-500" />
            </div>
            <ol className="divide-y divide-cream-100">
              {recipe.steps.map((step) => (
                <li key={step.stepNumber} className="flex gap-3 px-4 py-3.5 sm:gap-4 sm:px-5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-cream-100 font-display text-sm font-semibold text-forest-800">
                    {step.stepNumber}
                  </span>
                  <p className="text-sm leading-relaxed text-stone-700">{step.instruction}</p>
                </li>
              ))}
            </ol>
          </section>

        </div>

        <aside className="space-y-4 lg:sticky lg:top-6">
          <div className="card p-4">
            <h2 className="font-display text-base text-forest-900">Ringkasan resep</h2>
            <dl className="mt-3 space-y-2.5 text-xs">
              {[
                { label: "Persiapan", value: formatMinutes(recipe.prepMinutes) },
                { label: "Memasak", value: formatMinutes(recipe.cookMinutes) },
                { label: "Total", value: formatMinutes(recipe.totalMinutes) },
                { label: "Porsi", value: `${recipe.servings} porsi` },
                { label: "Bahan wajib", value: `${required.length} bahan` },
                { label: "Bahan opsional", value: `${optional.length} bahan` },
                { label: "Energi", value: recipe.calories ? `+/- ${recipe.calories} kkal / porsi` : "-" },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-2 border-b border-cream-100 pb-2 last:border-0 last:pb-0">
                  <dt className="text-stone-500">{item.label}</dt>
                  <dd className="font-semibold text-forest-900">{item.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-3 flex flex-col gap-2">
              <FavoriteButton
                recipeId={recipe.id}
                initialFavorite={favoriteIds.includes(recipe.id)}
                variant="full"
                className="w-full"
              />
              <div className="sm:hidden">
                <ShareButton title={recipe.title} text={recipe.description} />
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-forest-100 bg-forest-50/70 p-4">
            <span className="chip border-forest-100 bg-white text-forest-700">
              <SparkIcon className="h-3.5 w-3.5" /> Tips dapur
            </span>
            <p className="mt-2.5 text-xs leading-relaxed text-forest-800">
              Tekan <span className="font-semibold">Simpan bahan ini ke dapurku</span> agar bahan resep
              ini tersedia saat kamu membuat resep baru. Bahan opsional tetap boleh dilewati.
            </p>
            <Link href="/generate" className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-forest-800 hover:text-clay-600">
              Buat resep dari bahanmu <LeafIcon className="h-3.5 w-3.5" />
            </Link>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section>
          <SectionHeading eyebrow="Masih lapar?" title="Resep serupa" href="/explore" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <RecipeCard key={item.id} recipe={item} isFavorite={favoriteIds.includes(item.id)} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
