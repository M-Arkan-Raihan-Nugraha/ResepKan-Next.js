import Link from "next/link";
import type { RecipeSummary } from "@/lib/types";
import { formatMinutes } from "@/lib/format";
import { FavoriteButton } from "./favorite-button";
import { ClockIcon, MapPinIcon, UsersIcon } from "./icons";
import { MatchPill } from "./match-ring";

export function RecipeCard({
  recipe,
  isFavorite = false,
  match,
  variant = "grid",
  className = "",
}: {
  recipe: RecipeSummary;
  isFavorite?: boolean;
  match?: { percent: number; tone: string; missingCount: number };
  variant?: "grid" | "rail";
  className?: string;
}) {
  return (
    <article
      className={`group relative overflow-hidden rounded-3xl border border-cream-200 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-float ${
        variant === "rail" ? "w-[255px] shrink-0 snap-start sm:w-[280px]" : ""
      } ${className}`}
    >
      <Link href={`/recipes/${recipe.slug}`} className="block focus-visible:outline-none">
        <div className="relative aspect-[4/3] overflow-hidden bg-cream-200">
          {recipe.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={recipe.imageUrl}
              alt={recipe.title}
              loading="lazy"
              title={recipe.imageCredit ? `Foto: ${recipe.imageCredit} (${recipe.imageLicense})` : undefined}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="grid h-full w-full place-items-center bg-cream-200 font-display text-3xl text-forest-500">
              {recipe.title.charAt(0)}
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-forest-900/60 to-transparent" />
          <div className="absolute bottom-3 left-3 right-3 flex items-center gap-1.5 text-[10px] font-semibold text-cream-50 sm:text-[11px]">
            <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {recipe.region} - {recipe.difficulty}
            </span>
          </div>
          {match && (
            <div className="absolute bottom-3 right-3">
              <MatchPill percent={match.percent} tone={match.tone} />
            </div>
          )}
        </div>

        <div className="space-y-2 p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-clay-500 sm:text-[10px]">
              {recipe.category}
            </span>
            <span className="h-1 w-1 rounded-full bg-cream-300" />
            <span className="text-[9px] font-medium uppercase tracking-wide text-stone-400 sm:text-[10px]">
              {recipe.ingredientCount} bahan
            </span>
          </div>
          <h3 className="font-display text-base leading-snug text-forest-900 sm:text-lg">{recipe.title}</h3>
          <p className="line-clamp-2 text-[11px] leading-relaxed text-stone-500 sm:text-xs">{recipe.description}</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[10px] font-medium text-forest-700 sm:text-[11px]">
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon className="h-3.5 w-3.5 text-forest-500" />
              {formatMinutes(recipe.totalMinutes)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <UsersIcon className="h-3.5 w-3.5 text-forest-500" />
              {recipe.servings} porsi
            </span>
          </div>
        </div>
      </Link>

      <FavoriteButton
        recipeId={recipe.id}
        initialFavorite={isFavorite}
        className="absolute right-3 top-3 shadow-sm"
      />
    </article>
  );
}

export function RecipeRail({ recipes, favoriteIds = [] }: { recipes: RecipeSummary[]; favoriteIds?: string[] }) {
  return (
    <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
      {recipes.map((recipe) => (
        <RecipeCard
          key={recipe.id}
          recipe={recipe}
          variant="rail"
          isFavorite={favoriteIds.includes(recipe.id)}
        />
      ))}
    </div>
  );
}
