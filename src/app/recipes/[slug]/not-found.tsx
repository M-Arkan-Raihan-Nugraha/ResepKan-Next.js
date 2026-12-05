import Link from "next/link";
import { EmptyState } from "@/components/ui";
import { SearchIcon } from "@/components/icons";

export default function RecipeNotFound() {
  return (
    <EmptyState
      icon={<SearchIcon className="h-6 w-6" />}
      title="Resep tidak ditemukan"
      description="Resep yang kamu cari mungkin sudah dipindahkan atau belum diterbitkan. Coba jelajahi katalog resep kami."
      action={
        <Link href="/explore" className="btn-primary btn-sm">
          Jelajah resep
        </Link>
      }
    />
  );
}
