import type { Metadata } from "next";
import { GenerateClient } from "@/components/generate-client";
import { getPopularIngredients } from "@/lib/data/store";
import { isUnlimitedQuotaUser } from "@/lib/quota";
import { getViewer } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Buat resep",
  description: "Pilih bahan yang ada di dapur, atur preferensi, lalu biarkan AI menyusun resep lengkap.",
};

export default async function GeneratePage() {
  const [ingredients, viewer] = await Promise.all([getPopularIngredients(500), getViewer()]);

  return (
    <div className="space-y-5">
      <header>
        <p className="eyebrow">Generate AI</p>
        <h1 className="mt-1.5 font-display text-3xl leading-tight text-forest-900 sm:text-4xl">
          Apa yang bisa dimasak hari ini?
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-stone-600">
          Pilih bahan yang tersedia, atur tingkat pedas dan waktu masak, lalu ResepKan menyusun resep
          lengkap dengan takaran dan langkah. Simpan ke koleksi untuk dibuka lagi kapan saja.
        </p>
      </header>

      <GenerateClient
        ingredients={ingredients}
        isAuthenticated={viewer.isAuthenticated}
        isUnlimited={isUnlimitedQuotaUser(viewer.email)}
      />
    </div>
  );
}
