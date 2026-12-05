import type { Metadata } from "next";
import Link from "next/link";
import { BookIcon, ChefIcon, ClockIcon, SparkIcon, UsersIcon } from "@/components/icons";
import { EmptyState } from "@/components/ui";
import { formatMinutes } from "@/lib/format";
import { listUserRecipes } from "@/lib/data/store";
import { getViewer } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Koleksi Saya",
  description: "Resep hasil generate AI yang sudah kamu simpan.",
};

export default async function CollectionPage() {
  const viewer = await getViewer();

  if (!viewer.isAuthenticated) {
    return (
      <div className="space-y-5">
        <header>
          <p className="eyebrow">Koleksi</p>
          <h1 className="mt-1.5 font-display text-3xl leading-tight text-forest-900 sm:text-4xl">Resep simpananmu</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-stone-600">
            Masuk untuk menyimpan resep AI, membuka Cooking Mode, dan membawanya ke perangkat lain.
          </p>
        </header>
        <EmptyState
          icon={<BookIcon className="h-6 w-6" />}
          title="Masuk untuk membuka koleksi"
          description="Resep yang kamu simpan terikat ke akun, jadi bisa dibuka lagi kapan saja tanpa generate ulang."
          action={
            <Link href="/login?next=/collections" className="btn-primary">
              Masuk ke ResepKan
            </Link>
          }
        />
      </div>
    );
  }

  const recipes = await listUserRecipes(viewer.id);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Koleksi</p>
          <h1 className="mt-1.5 font-display text-3xl leading-tight text-forest-900 sm:text-4xl">Resep simpananmu</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-stone-600">
            {recipes.length > 0
              ? `${recipes.length} resep AI tersimpan. Buka Cooking Mode saat siap memasak.`
              : "Belum ada resep tersimpan. Buat resep pertamamu dari bahan yang ada di dapur."}
          </p>
        </div>
        <Link href="/generate" className="btn-primary btn-sm">
          <SparkIcon className="h-4 w-4" />
          Buat resep
        </Link>
      </header>

      {recipes.length === 0 ? (
        <EmptyState
          icon={<ChefIcon className="h-6 w-6" />}
          title="Koleksi masih kosong"
          description="Pilih bahan di halaman Buat Resep, lalu tekan Simpan. Resep akan muncul di sini dan bisa dibuka tanpa memanggil AI lagi."
          action={
            <Link href="/generate" className="btn-primary">
              Mulai generate
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {recipes.map((recipe) => (
            <article key={recipe.id} className="card overflow-hidden">
              <Link href={`/collections/${recipe.slug}/cook`} className="block p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="eyebrow">{recipe.category}</p>
                  <span className="chip">{recipe.difficulty}</span>
                </div>
                <h2 className="mt-2 font-display text-xl leading-snug text-forest-900">{recipe.title}</h2>
                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-stone-500">{recipe.description}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-forest-700">
                  <span className="chip">
                    <ClockIcon className="h-3.5 w-3.5" />
                    {formatMinutes(recipe.totalMinutes)}
                  </span>
                  <span className="chip">
                    <UsersIcon className="h-3.5 w-3.5" />
                    {recipe.servings} porsi
                  </span>
                  <span className="chip">{recipe.ingredientCount} bahan</span>
                </div>
                <p className="mt-4 text-xs font-semibold text-forest-700">Buka Cooking Mode →</p>
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
