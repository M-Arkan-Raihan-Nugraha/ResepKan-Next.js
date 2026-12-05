import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { InstallAppButton } from "@/components/pwa";
import { LogoutButton } from "@/components/logout-button";
import { getFavoriteRecipes, getRecipeStats, listUserRecipes } from "@/lib/data/store";
import { initials } from "@/lib/format";
import { getViewer } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Profil dan dapur",
  description: "Ringkasan aktivitas memasak, koleksi resep AI, dan favoritmu.",
};

export default async function ProfilePage() {
  const viewer = await getViewer();
  const [favorites, stats, savedRecipes] = await Promise.all([
    getFavoriteRecipes(viewer.id),
    getRecipeStats(),
    viewer.isAuthenticated ? listUserRecipes(viewer.id) : Promise.resolve([]),
  ]);
  const displayName = viewer.name ?? viewer.email ?? "Tamu Dapur";

  return (
    <div className="space-y-5">
      <header className="relative overflow-hidden rounded-[2rem] border border-cream-200 bg-white p-5 shadow-card sm:p-6">
        <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-clay-50" aria-hidden />
        <div className="relative flex items-start gap-3 sm:items-center">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-3xl bg-forest-800 font-display text-xl font-semibold text-cream-50">
            {initials(displayName) || "RK"}
          </span>
          <div className="min-w-0 flex-1">
            <p className="eyebrow">Profil dapur</p>
            <h1 className="mt-0.5 break-words font-display text-2xl leading-tight text-forest-900">
              {displayName}
            </h1>
            <p className="mt-0.5 text-xs text-stone-500">
              {viewer.isAuthenticated
                ? "Favorit dan koleksi tersimpan di akunmu"
                : "Favorit tersimpan di perangkat ini"}
            </p>
          </div>
        </div>

        <div className="relative mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          {viewer.isAuthenticated ? (
            <>
              <span className="chip w-fit">Akun aktif</span>
              <LogoutButton />
            </>
          ) : (
            <Link href="/login" className="btn-primary btn-sm w-full sm:w-auto">
              Masuk / daftar
            </Link>
          )}
          <InstallAppButton />
        </div>

        <div className="relative mt-5 grid grid-cols-3 gap-2.5">
          {[
            { value: favorites.length, label: "Favorit", href: "/favorites" },
            { value: savedRecipes.length, label: "Koleksi AI", href: "/collections" },
            { value: stats.recipeCount, label: "Resep katalog", href: "/explore" },
          ].map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="rounded-2xl border border-cream-200 bg-cream-50/70 p-3 transition hover:border-forest-200 hover:bg-white"
            >
              <p className="font-display text-xl leading-none text-forest-900">{item.value}</p>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-stone-400">
                {item.label}
              </p>
            </Link>
          ))}
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px] lg:items-start">
        <div className="space-y-5">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl text-forest-900">Favorit terbaru</h2>
              <Link href="/favorites" className="text-xs font-bold text-forest-700 hover:text-clay-600">
                Lihat semua
              </Link>
            </div>
            {favorites.length === 0 ? (
              <div className="card p-5 text-sm text-stone-500">
                Belum ada favorit.{" "}
                <Link href="/generate" className="font-semibold text-forest-800 underline underline-offset-2">
                  Buat resep dari bahanmu
                </Link>
                .
              </div>
            ) : (
              <ul className="grid grid-cols-3 gap-2.5">
                {favorites.slice(0, 6).map((recipe) => (
                  <li key={recipe.id} className="overflow-hidden rounded-2xl border border-cream-200 bg-white">
                    <Link href={`/recipes/${recipe.slug}`}>
                      {recipe.imageUrl && (
                        <Image
                          src={recipe.imageUrl}
                          alt={recipe.title}
                          width={300}
                          height={300}
                          loading="lazy"
                          className="aspect-square w-full object-cover"
                        />
                      )}
                      <p className="line-clamp-2 px-2 py-1.5 text-[11px] font-semibold leading-snug text-forest-900">
                        {recipe.title}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-3">
          <div className="card p-4">
            <p className="eyebrow">Dapurmu</p>
            <h2 className="mt-1 font-display text-lg text-forest-900">Siap memasak?</h2>
            <p className="mt-1 text-xs leading-relaxed text-stone-500">
              Tambahkan bahan yang tersedia dan buat resep baru yang bisa langsung dimasak.
            </p>
            <Link
              href="/generate"
              className="mt-3 flex items-center justify-center rounded-2xl bg-forest-800 px-4 py-3 text-xs font-bold text-cream-50 transition hover:bg-forest-700"
            >
              Buat resep
            </Link>
          </div>
          <div className="rounded-3xl border border-forest-100 bg-forest-50/70 p-4">
            <p className="text-sm font-semibold text-forest-900">Tips dapur</p>
            <p className="mt-1 text-[11px] leading-relaxed text-forest-700/80">
              Bumbu dasar seperti garam, gula pasir, gula merah, minyak goreng, air, dan merica dihitung tersedia.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
