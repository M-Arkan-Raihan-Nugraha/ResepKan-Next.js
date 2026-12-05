import Link from "next/link";
import { EmptyState } from "@/components/ui";
import { MapPinIcon } from "@/components/icons";

export default function NotFound() {
  return (
    <div className="py-6">
      <EmptyState
        icon={<MapPinIcon className="h-6 w-6" />}
        title="Halaman tidak ditemukan"
        description="Alamat yang kamu buka tidak tersedia. Kembali ke beranda atau jelajahi katalog resep hari ini."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Link href="/" className="btn-primary btn-sm">
              Ke beranda
            </Link>
            <Link href="/explore" className="btn-ghost btn-sm">
              Jelajah resep
            </Link>
          </div>
        }
      />
    </div>
  );
}
