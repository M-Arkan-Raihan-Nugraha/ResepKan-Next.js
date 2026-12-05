import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { LeafIcon, PotIcon } from "@/components/icons";

export const metadata: Metadata = {
  title: "Mode offline",
  description: "ResepKan sedang offline. Beberapa halaman tetap tersedia dari cache.",
};

export default function OfflinePage() {
  return (
    <div className="mx-auto max-w-md space-y-5 py-8 text-center">
      <Brand className="justify-center" />
      <div className="card p-6">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-cream-100 text-forest-700">
          <PotIcon className="h-7 w-7" />
        </span>
        <h1 className="mt-3 font-display text-2xl text-forest-900">Dapur sedang tanpa sinyal</h1>
        <p className="mt-2 text-sm leading-relaxed text-stone-600">
          Koneksi internet terputus. Halaman yang pernah kamu buka masih bisa diakses dari cache.
          Coba sambungkan kembali lalu muat ulang.
        </p>
        <Link href="/" className="btn-primary btn-sm mt-4">
          Coba lagi
        </Link>
      </div>
      <p className="inline-flex items-center gap-1.5 text-[11px] text-stone-400">
        <LeafIcon className="h-3.5 w-3.5" /> ResepKan - dibuat untuk dapur yang sibuk
      </p>
    </div>
  );
}
