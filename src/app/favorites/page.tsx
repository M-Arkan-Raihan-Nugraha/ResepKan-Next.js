import type { Metadata } from "next";
import Link from "next/link";
import { RecipeCard } from "@/components/recipe-card";
import { EmptyState, InfoBanner } from "@/components/ui";
import { HeartIcon, PotIcon } from "@/components/icons";
import { getFavoriteRecipes } from "@/lib/data/store";
import { getViewer } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Favorit saya",
  description: "Resep Indonesia yang kamu simpan di ResepKan.",
};

export default async function FavoritesPage() {
  const viewer = await getViewer();
  const favorites = await getFavoriteRecipes(viewer.id);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Koleksi pribadi</p>
          <h1 className="mt-1.5 font-display text-3xl leading-tight text-forest-900 sm:text-4xl">
            Favorit saya
          </h1>
          <p className="mt-2 text-sm text-stone-600">
            {favorites.length > 0
              ? `${favorites.length} resep siap dimasak kapan saja.`
              : "Simpan resep dari halaman detail agar mudah ditemukan lagi."}
          </p>
        </div>
        <Link href="/explore" className="btn-ghost btn-sm">
          Tambah resep
        </Link>
      </header>

      <InfoBanner title={viewer.isAuthenticated ? "Tersinkron dengan akun" : "Mode tamu perangkat"} tone="cream">
        {viewer.isAuthenticated
          ? `Favorit tersimpan pada akun ${viewer.email ?? "kamu"} dan tersedia di semua perangkat.`
          : "Favorit disimpan di perangkat ini. Masuk agar koleksimu bisa dibuka dari perangkat lain."}{" "}
        {!viewer.isAuthenticated && (
          <Link href="/login" className="font-bold underline decoration-clay-400 underline-offset-2">
            Masuk sekarang
          </Link>
        )}
      </InfoBanner>

      {favorites.length === 0 ? (
        <EmptyState
          icon={<HeartIcon className="h-6 w-6" />}
          title="Belum ada resep favorit"
          description="Tekan ikon hati pada kartu resep atau halaman detail untuk menyimpannya di sini."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/explore" className="btn-primary btn-sm">
                Jelajah resep
              </Link>
              <Link href="/generate" className="btn-ghost btn-sm">
                <PotIcon className="h-4 w-4" /> Buat resep
              </Link>
            </div>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {favorites.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} isFavorite />
          ))}
        </div>
      )}
    </div>
  );
}
