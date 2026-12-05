import type { Metadata } from "next";
import Link from "next/link";
import { ExploreFilters, type FilterState } from "@/components/explore-filters";
import { RecipeCard } from "@/components/recipe-card";
import { EmptyState } from "@/components/ui";
import { ArrowRightIcon, SearchIcon } from "@/components/icons";
import type { RecipeFilters } from "@/lib/types";
import { countRecipes, getFavoriteIds, listRecipes } from "@/lib/data/store";
import { getViewer } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Jelajah resep",
  description:
    "Cari resep masakan Indonesia berdasarkan kategori, daerah, tingkat kesulitan, dan waktu memasak.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export default async function ExplorePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const filter: FilterState = {
    q: first(params.q),
    kategori: first(params.kategori),
    daerah: first(params.daerah),
    kesulitan: first(params.kesulitan),
    maks: first(params.maks),
    alat: first(params.alat),
    pedas: first(params.pedas),
  };
  const maxMinutes = Number(filter.maks);
  const spice: RecipeFilters["spice"] =
    filter.pedas === "mild" || filter.pedas === "medium" || filter.pedas === "hot"
      ? filter.pedas
      : undefined;
  const filters = {
    q: filter.q || undefined,
    category: filter.kategori || undefined,
    region: filter.daerah || undefined,
    difficulty: filter.kesulitan || undefined,
    maxMinutes: Number.isFinite(maxMinutes) && maxMinutes > 0 ? maxMinutes : undefined,
    equipment: filter.alat || undefined,
    spice,
  };
  const pageParam = Number(first(params.page));
  const page = Number.isFinite(pageParam) && pageParam > 0 ? Math.floor(pageParam) : 1;
  const PAGE_SIZE = 24;
  const offset = (page - 1) * PAGE_SIZE;

  const viewer = await getViewer();
  const [recipes, favoriteIds, total] = await Promise.all([
    listRecipes({ ...filters, limit: PAGE_SIZE, offset }),
    getFavoriteIds(viewer.id),
    countRecipes(filters),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const buildHref = (targetPage: number) => {
    const search = new URLSearchParams();
    if (filter.q) search.set("q", filter.q);
    if (filter.kategori) search.set("kategori", filter.kategori);
    if (filter.daerah) search.set("daerah", filter.daerah);
    if (filter.kesulitan) search.set("kesulitan", filter.kesulitan);
    if (filter.maks) search.set("maks", filter.maks);
    if (filter.alat) search.set("alat", filter.alat);
    if (filter.pedas) search.set("pedas", filter.pedas);
    if (targetPage > 1) search.set("page", String(targetPage));
    const query = search.toString();
    return query ? `/explore?${query}` : "/explore";
  };

  return (
    <div className="space-y-5">
      <header>
        <p className="eyebrow">Jelajah resep</p>
        <h1 className="mt-1.5 font-display text-3xl leading-tight text-forest-900 sm:text-4xl">
          Temukan masakan Nusantara berikutnya
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-stone-600">
          {total} resep tersedia dalam katalog. Gunakan filter untuk mempersempit pilihan,
          atau buat resep baru dari bahanmu.
        </p>
      </header>

      <ExploreFilters key={JSON.stringify(filter)} initial={filter} />

      <div className="flex items-center justify-between border-t border-cream-200 pt-3">
        <p className="text-xs text-stone-500">
          <span className="font-bold text-forest-800">{recipes.length}</span> resep di halaman ini
          {filter.q && (
            <>
              {" "}untuk <span className="font-semibold text-forest-800">&ldquo;{filter.q}&rdquo;</span>
            </>
          )}
        </p>
        <Link
          href="/generate"
          className="inline-flex items-center gap-1 text-xs font-bold text-forest-700 hover:text-clay-600"
        >
          Buat resep
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </Link>
      </div>

      {recipes.length === 0 ? (
        <EmptyState
          icon={<SearchIcon className="h-6 w-6" />}
          title="Belum ada resep yang cocok"
          description="Coba kata kunci lain, longgarkan filter, atau lihat seluruh katalog resep yang tersedia."
          action={
            <Link href="/explore" className="btn-primary btn-sm">
              Reset pencarian
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {recipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} isFavorite={favoriteIds.includes(recipe.id)} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <nav className="flex items-center justify-between gap-3 border-t border-cream-200 pt-4" aria-label="Navigasi halaman">
          {page > 1 ? (
            <Link href={buildHref(page - 1)} className="btn-ghost btn-sm">
              Sebelumnya
            </Link>
          ) : (
            <span />
          )}
          <span className="text-xs font-semibold text-stone-500">
            Halaman {page} dari {totalPages}
          </span>
          {page < totalPages ? (
            <Link href={buildHref(page + 1)} className="btn-ghost btn-sm">
              Berikutnya
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
