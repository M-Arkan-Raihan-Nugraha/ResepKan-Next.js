import Link from "next/link";
import { RecipeRail } from "@/components/recipe-card";
import { SectionHeading, StatChip } from "@/components/ui";
import { ArrowRightIcon, BookIcon, ChefIcon, ClockIcon, FlameIcon, LeafIcon, MapPinIcon, PotIcon, SparkIcon, UsersIcon } from "@/components/icons";
import { getCategoryCounts, getFavoriteRecipes, getFeaturedRecipes, getRecipeStats, listUserRecipes } from "@/lib/data/store";
import { FOOD_IMAGES } from "@/lib/data/seed-data";
import { getViewer } from "@/lib/session";
import { RECIPE_CATEGORIES } from "@/lib/constants";
import Image from "next/image";
import { formatMinutes } from "@/lib/format";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    icon: PotIcon,
    title: "Pilih bahan",
    body: "Centang bahan yang ada di dapur. Bumbu dasar seperti garam dan minyak bisa dianggap tersedia.",
  },
  {
    icon: SparkIcon,
    title: "AI menyusun resep",
    body: "Atur pedas, waktu, dan gaya masak. AI menulis takaran serta langkah yang bisa langsung diikuti.",
  },
  {
    icon: ChefIcon,
    title: "Simpan & masak",
    body: "Simpan ke koleksi, lalu buka Cooking Mode dengan timer dan checklist bahan.",
  },
];

export async function HomeAppPage() {
  const viewer = await getViewer();
  const [stats, favorites, categoryCounts, savedRecipes] = await Promise.all([
    getRecipeStats(),
    getFavoriteRecipes(viewer.id),
    getCategoryCounts(),
    viewer.isAuthenticated ? listUserRecipes(viewer.id) : Promise.resolve([]),
  ]);
  const favoriteIds = favorites.map((item) => item.id);

  return (
    <div className="space-y-10 sm:space-y-12">
      <section className="rounded-[2rem] border border-cream-200 bg-cream-100/70 p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="eyebrow">Beranda dapur</p>
            <h1 className="mt-1 font-display text-2xl text-forest-900 sm:text-3xl">
              {viewer.name ? `Halo, ${viewer.name}` : "Apa yang tersedia di dapur hari ini?"}
            </h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-stone-600">
              Pilih bahan untuk generate resep baru, lanjutkan resep tersimpan, atau jelajahi katalog Nusantara.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/generate" className="btn-primary btn-sm">
              Generate resep
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <Link href="/explore" className="btn-ghost btn-sm">
              Jelajah katalog
            </Link>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <Link href="/favorites" className="rounded-2xl border border-cream-200 bg-white/80 p-3 transition hover:border-forest-200">
            <p className="font-display text-lg leading-none text-forest-900">{favorites.length}</p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-stone-400">Favorit</p>
          </Link>
          <Link href="/collections" className="rounded-2xl border border-cream-200 bg-white/80 p-3 transition hover:border-forest-200">
            <p className="font-display text-lg leading-none text-forest-900">{savedRecipes.length}</p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-stone-400">Koleksi AI</p>
          </Link>
          <Link href="/explore" className="rounded-2xl border border-cream-200 bg-white/80 p-3 transition hover:border-forest-200">
            <p className="font-display text-lg leading-none text-forest-900">{stats.recipeCount}</p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-stone-400">Resep katalog</p>
          </Link>
        </div>
      </section>

      {savedRecipes.length > 0 && (
        <section>
          <SectionHeading eyebrow="Koleksi AI" title="Racikan terakhirmu" href="/collections" linkLabel="Semua koleksi" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {savedRecipes.slice(0, 3).map((recipe) => (
              <Link
                key={recipe.id}
                href={`/collections/${recipe.slug}/cook`}
                className="card flex flex-col justify-between p-4 transition hover:-translate-y-0.5 hover:border-forest-200"
              >
                <div>
                  <p className="eyebrow">{recipe.category}</p>
                  <h3 className="mt-1 font-display text-lg text-forest-900">{recipe.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-stone-500">{recipe.description}</p>
                </div>
                <p className="mt-3 text-xs font-semibold text-forest-700">Buka Cooking Mode</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {favorites.length > 0 && (
        <section>
          <SectionHeading eyebrow="Dapur tersimpan" title="Lanjutkan masak" href="/favorites" linkLabel="Semua favorit" />
          <RecipeRail recipes={favorites} favoriteIds={favoriteIds} />
        </section>
      )}

      <section>
        <SectionHeading eyebrow="Mulai dari keinginan" title="Hari ini mau masak apa?" href="/explore" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {RECIPE_CATEGORIES.filter((category) => category !== "Hidangan Manis").map((category, index) => {
            const icons = [PotIcon, ChefIcon, LeafIcon, FlameIcon, SparkIcon];
            const Icon = icons[index % icons.length];
            const count = categoryCounts[category] ?? 0;
            return (
              <Link
                key={category}
                href={`/explore?kategori=${encodeURIComponent(category)}`}
                className="group flex flex-col gap-2 rounded-2xl border border-cream-200 bg-white p-3.5 shadow-card transition hover:-translate-y-0.5 hover:border-forest-200"
              >
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-cream-100 text-forest-700 group-hover:bg-forest-800 group-hover:text-cream-50">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <span className="text-sm font-semibold leading-tight text-forest-900">{category}</span>
                <span className="text-[10px] font-medium uppercase tracking-wide text-stone-400">{count} resep</span>
              </Link>
            );
          })}
        </div>
      </section>

      <section>
        <SectionHeading
          eyebrow="Jelajah rasa"
          title="Dari Sabang sampai Merauke"
          description="Filter resep berdasarkan wilayah untuk menemukan cita rasa favoritmu."
          href="/explore"
        />
        <div className="flex flex-wrap gap-2">
          {["Sumatra", "Jawa", "Kalimantan", "Sulawesi", "Bali & Nusa Tenggara", "Maluku", "Papua"].map((region) => (
            <Link key={region} href={`/explore?daerah=${encodeURIComponent(region)}`} className="chip px-4 py-2.5 text-xs">
              <MapPinIcon className="h-3.5 w-3.5 text-clay-500" />
              {region}
            </Link>
          ))}
        </div>
      </section>

      <section className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-cream-200 bg-cream-100/60 px-4 py-3.5 sm:flex-row sm:items-center">
        <p className="inline-flex items-center gap-2 text-xs text-forest-700">
          <ClockIcon className="h-4 w-4 text-clay-500" />
          Total {formatMinutes(stats.totalMinutes)} waktu memasak terkurasi di ResepKan.
        </p>
        <Link href="/generate" className="inline-flex items-center gap-1 text-xs font-bold text-forest-800 hover:text-clay-600">
          Mulai dari dapurmu
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </Link>
      </section>
    </div>
  );
}

export default async function LandingPage() {
  const viewer = await getViewer();
  const [stats, featured, favorites] = await Promise.all([
    getRecipeStats(),
    getFeaturedRecipes(6),
    getFavoriteRecipes(viewer.id),
  ]);
  const favoriteIds = favorites.map((item) => item.id);

  const features = [
    {
      icon: LeafIcon,
      title: "Manfaatkan bahan yang ada",
      body: "Punya 1-2 bahan saja? Tetap bisa langsung generate resep tanpa harus belanja bahan tambahan.",
    },
    {
      icon: FlameIcon,
      title: "Sesuaikan selera & alat",
      body: "Atur tingkat pedas, batas waktu, jumlah porsi, hingga alat masak seperti wajan atau rice cooker.",
    },
    {
      icon: ClockIcon,
      title: "Cooking Mode + Timer",
      body: "Panduan langkah demi langkah dengan timer otomatis sesuai resep dan skala porsi langsung.",
    },
    {
      icon: BookIcon,
      title: "Simpan ke koleksi",
      body: "Resep AI favoritmu tersimpan rapi di akun untuk dimasak ulang kapan saja.",
    },
  ];

  return (
    <div className="space-y-12 sm:space-y-16">
      <section className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
        <div className="animate-rise min-w-0">
          <span className="chip-clay">
            <SparkIcon className="h-3.5 w-3.5" />
            Asisten dapur berbasis bahan
          </span>
          <h1 className="mt-4 font-display text-[clamp(2.15rem,6vw,3.65rem)] font-semibold leading-[1.03] text-forest-900">
            Masak enak dari bahan yang{" "}
            <span className="relative inline-block text-clay-500">
              sudah ada
              <svg viewBox="0 0 200 12" className="absolute -bottom-1 left-0 h-2.5 w-full text-saffron-300" preserveAspectRatio="none" aria-hidden>
                <path d="M2 8C50 2 150 2 198 8" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" />
              </svg>
            </span>{" "}
            di dapurmu.
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-stone-600 sm:text-base">
            Pilih bahan yang tersedia, dan ResepKan menyusun resep lengkap dengan takaran porsi, langkah, dan
            Cooking Mode. Katalog resep Nusantara juga bisa dijelajahi kapan saja.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/generate" className="btn-primary">
              Buat resep AI
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <Link href="/explore" className="btn-ghost">
              Jelajah resep
            </Link>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <StatChip icon={<ChefIcon className="h-4 w-4" />} value={`${stats.recipeCount}`} label="Resep" />
            <StatChip icon={<LeafIcon className="h-4 w-4" />} value={`${stats.ingredientCount}`} label="Bahan" />
            <StatChip icon={<MapPinIcon className="h-4 w-4" />} value={`${stats.regionCount}`} label="Daerah" />
          </div>
        </div>
        <div className="relative min-w-0">
          <div className="relative overflow-hidden rounded-[2rem] border border-cream-200 bg-cream-200 shadow-card">
            <Image
              src={FOOD_IMAGES.spread}
              alt="Aneka masakan Indonesia di atas meja kayu"
              className="h-[280px] w-full object-cover sm:h-[360px] lg:h-[420px]"
              width={1200}
              height={800}
              loading="eager"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-forest-900/70 via-forest-900/5 to-transparent" />
            <Link
              href="/generate"
              className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-2xl border border-white/40 bg-cream-50/95 p-3 backdrop-blur transition hover:bg-white"
            >
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-clay-500">Mulai dari bahanmu</p>
                <p className="font-display text-sm text-forest-900">Buat resep baru dalam hitungan detik</p>
              </div>
              <ArrowRightIcon className="h-4 w-4 shrink-0 text-forest-700" />
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: PotIcon, title: "Pilih bahan", text: "Centang isi dapurmu dalam beberapa detik." },
          { icon: SparkIcon, title: "AI menyusun resep", text: "Takaran, porsi, dan langkah dibuat sesuai preferensimu." },
          { icon: ChefIcon, title: "Mulai memasak", text: "Simpan ke koleksi dan buka Cooking Mode." },
        ].map((item, index) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="card p-5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-cream-100 text-forest-700">
                <Icon className="h-5 w-5" />
              </span>
              <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.16em] text-clay-500">0{index + 1}</p>
              <h2 className="mt-1 font-display text-xl text-forest-900">{item.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-stone-500">{item.text}</p>
            </div>
          );
        })}
      </section>

      <section className="rounded-[2rem] border border-cream-200 bg-cream-100/70 p-5 sm:p-7">
        <div className="max-w-xl">
          <p className="eyebrow">Kenapa ResepKan</p>
          <h2 className="mt-1.5 font-display text-2xl text-forest-900 sm:text-3xl">
            Dirancang untuk dapur sehari-hari.
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-stone-600">
            Fokus pada bahan yang kamu miliki, lengkap dengan alat bantu memasak yang praktis.
          </p>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-2xl border border-cream-200 bg-white p-4 shadow-card">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-forest-50 text-forest-700">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <h3 className="mt-3 font-display text-base text-forest-900">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-500">{item.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {featured.length > 0 && (
        <section>
          <SectionHeading
            eyebrow="Inspirasi dapur"
            title="Resep pilihan Nusantara"
            description="Jelajahi resep kurasi siap masak atau jadikan referensi sebelum membuat versimu sendiri."
            href="/explore"
            linkLabel="Semua resep"
          />
          <RecipeRail recipes={featured} favoriteIds={favoriteIds} />
        </section>
      )}

      <section className="rounded-[2rem] bg-forest-800 p-6 text-cream-50 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-saffron-300">Dapurmu, titik mulainya</p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl">Ada bahan tersisa? Jadikan makanan yang berarti.</h2>
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-cream-100/75">
              <UsersIcon className="h-3.5 w-3.5 text-saffron-300" />
              Coba 1x gratis tanpa daftar, atau masuk untuk kuota 3 generate setiap hari.
            </p>
          </div>
          <Link href="/generate" className="btn shrink-0 bg-saffron-400 text-forest-900 hover:bg-saffron-300">
            Buat resep
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
