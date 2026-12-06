"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Brand } from "./brand";
import { BottomNav, SideNav } from "./navigation";
import { ArrowRightIcon, SparkIcon } from "./icons";

const LANDING_LINKS = [
  { href: "/home", label: "Beranda" },
  { href: "/explore", label: "Jelajah" },
  { href: "/collections", label: "Koleksi" },
  { href: "/profile", label: "Profil" },
];

export function SiteShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isLanding = pathname === "/";

  return (
    <div className="min-h-dvh overflow-x-clip lg:flex">
      {!isLanding && (
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col border-r border-cream-200 bg-cream-100/60 px-5 py-7 backdrop-blur lg:flex">
          <Brand />

          <div className="mt-8">
            <SideNav />
          </div>

          <div className="mt-auto space-y-3">
            <div className="rounded-3xl border border-cream-200 bg-white/80 p-4">
              <span className="chip-clay">
                <SparkIcon className="h-3.5 w-3.5" />
                Tips dapur
              </span>
              <p className="mt-3 font-display text-base leading-snug text-forest-900">
                Bumbu dasar dianggap tersedia.
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-500">
                Garam, gula pasir, gula merah, minyak goreng, air, dan merica tidak perlu kamu centang saat membuat resep.
              </p>
            </div>
            <p className="px-1 text-[10px] leading-relaxed text-stone-400">
              ResepKan - resep Nusantara untuk dapur sehari-hari
            </p>
          </div>
        </aside>
      )}

      <div className={`flex min-h-dvh w-full flex-col ${isLanding ? "" : "lg:pl-[272px]"}`}>
        <header
          className={`sticky top-0 z-30 border-b border-cream-200/80 bg-cream-50/90 backdrop-blur ${
            isLanding ? "" : "lg:hidden"
          }`}
        >
          <div className="container-app flex min-w-0 items-center justify-between gap-3 py-3">
            <Brand compact />

            {isLanding && (
              <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
                {LANDING_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="rounded-full px-3.5 py-2 text-xs font-semibold text-forest-700 transition hover:bg-white hover:text-forest-900"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            )}

            <div className="flex items-center gap-2">
              <Link
                href="/favorites"
                aria-label="Favorit"
                className="grid size-10 shrink-0 place-items-center rounded-full border border-cream-200 bg-white text-clay-500 transition hover:border-clay-200"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-[18px] w-[18px]" aria-hidden>
                  <path d="M12 20.5s-7.5-4.6-7.5-10A4.5 4.5 0 0 1 12 7.6a4.5 4.5 0 0 1 7.5 2.9c0 5.4-7.5 10-7.5 10Z" />
                </svg>
              </Link>
              {isLanding && (
                <Link href="/generate" className="btn-primary btn-sm shrink-0">
                  Buat resep
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
        </header>

        <main
          className={`container-app w-full min-w-0 flex-1 pt-5 sm:pt-6 lg:pb-16 lg:pt-10 ${
            isLanding ? "pb-10" : "pb-28"
          }`}
        >
          {children}
        </main>

        <footer className="container-app hidden border-t border-cream-200 pb-10 pt-6 text-xs text-stone-500 lg:block">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p>ResepKan - resep Nusantara untuk dapur sehari-hari.</p>
            <p className="text-stone-400">Masak dari bahan yang sudah ada.</p>
          </div>
        </footer>
      </div>

      {!isLanding && <BottomNav />}
    </div>
  );
}
