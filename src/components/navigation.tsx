"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookIcon, HomeIcon, SearchIcon, SparkIcon, UserIcon } from "./icons";

const items = [
  { href: "/home", label: "Beranda", icon: HomeIcon, exact: true },
  { href: "/explore", label: "Jelajah", icon: SearchIcon },
  { href: "/generate", label: "Buat", icon: SparkIcon, primary: true },
  { href: "/collections", label: "Koleksi", icon: BookIcon },
  { href: "/profile", label: "Profil", icon: UserIcon },
];

function useIsActive() {
  const pathname = usePathname();
  return (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };
}

export function BottomNav() {
  const isActive = useIsActive();

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-cream-200 bg-cream-50/95 backdrop-blur lg:hidden"
    >
      <ul className="safe-bottom mx-auto flex max-w-lg items-end justify-between px-3 pt-2">
        {items.map((item) => {
          const active = isActive(item.href, item.exact);
          const Icon = item.icon;
          if (item.primary) {
            return (
              <li key={item.href} className="-mt-6">
                <Link
                  href={item.href}
                  className={`flex flex-col items-center gap-1 ${active ? "text-forest-900" : "text-forest-700"}`}
                >
                  <span
                    className={`grid h-14 w-14 place-items-center rounded-2xl shadow-float transition active:scale-95 ${
                      active ? "bg-clay-500 text-white" : "bg-forest-800 text-cream-50"
                    }`}
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="text-[10px] font-semibold tracking-wide">{item.label}</span>
                </Link>
              </li>
            );
          }
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[10px] font-semibold transition ${
                  active ? "text-forest-900" : "text-stone-400 hover:text-forest-700"
                }`}
              >
                <Icon className={`h-[22px] w-[22px] ${active ? "text-clay-500" : ""}`} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SideNav() {
  const isActive = useIsActive();

  return (
    <nav aria-label="Navigasi desktop" className="space-y-1">
      {items.map((item) => {
        const active = isActive(item.href, item.exact);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition ${
              active
                ? "bg-white text-forest-900 shadow-card"
                : "text-forest-700/80 hover:bg-white/60 hover:text-forest-900"
            }`}
          >
            <Icon className={`h-5 w-5 ${active ? "text-clay-500" : "text-forest-500"}`} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
