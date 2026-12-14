import type { IngredientOption } from "../types";

/**
 * Data seed awal ResepKan - 35 masakan Indonesia + kamus bahan.
 * Dipakai oleh:
 *  - `src/lib/data/store.ts` (auto-seed PostgreSQL lokal / Supabase via Drizzle)
 *  - `scripts/generate-supabase-seed.ts` (menghasilkan `supabase/seed.sql`)
 */

const IMG = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=800&w=1200`;

export const FOOD_IMAGES = {
  spread: IMG(37338696),
  spreadWood: IMG(38406061),
  spreadDark: IMG(37065735),
  nasiGoreng: IMG(8570300),
  rendang: IMG(37080534),
  sate: IMG(37064801),
  gadoGado: IMG(37113568),
  soto: IMG(37026329),
  ayamBakar: IMG(37051566),
  tempe: IMG(36982090),
  tumis: IMG(37052498),
  lodeh: IMG(36075894),
  pisangGoreng: IMG(35215468),
  kolak: IMG(2173772),
  bihun: IMG(37052499),
} as const;

export const ingredientId = (index: number) =>
  `a1000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`;

export const recipeId = (index: number) =>
  `b2000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`;

type SeedIngredientInput = Omit<IngredientOption, "id">;

const ingredientInputs: SeedIngredientInput[] = [
  // Karbohidrat
  { slug: "nasi-putih", name: "Nasi putih", category: "Karbohidrat", unit: "porsi", isStaple: false },
  { slug: "bihun", name: "Bihun", category: "Karbohidrat", unit: "gram", isStaple: false },
  { slug: "tepung-terigu", name: "Tepung terigu", category: "Karbohidrat", unit: "gram", isStaple: false },
  { slug: "tepung-beras", name: "Tepung beras", category: "Karbohidrat", unit: "gram", isStaple: false },
  { slug: "kentang", name: "Kentang", category: "Karbohidrat", unit: "gram", isStaple: false },
  { slug: "singkong", name: "Singkong", category: "Karbohidrat", unit: "gram", isStaple: false },
  { slug: "jagung", name: "Jagung", category: "Sayur", unit: "buah", isStaple: false },
  { slug: "kembang-kol", name: "Kembang kol", category: "Sayur", unit: "gram", isStaple: false },
  // Protein
  { slug: "telur-ayam", name: "Telur ayam", category: "Protein", unit: "butir", isStaple: false },
  { slug: "daging-ayam", name: "Daging ayam", category: "Protein", unit: "gram", isStaple: false },
  { slug: "daging-sapi", name: "Daging sapi", category: "Protein", unit: "gram", isStaple: false },
  { slug: "tahu-putih", name: "Tahu putih", category: "Protein", unit: "papan", isStaple: false },
  { slug: "tempe-kedelai", name: "Tempe kedelai", category: "Protein", unit: "papan", isStaple: false },
  { slug: "udang", name: "Udang", category: "Protein", unit: "gram", isStaple: false },
  // Sayur & rempah
  { slug: "bawang-merah", name: "Bawang merah", category: "Sayur", unit: "siung", isStaple: false },
  { slug: "bawang-putih", name: "Bawang putih", category: "Sayur", unit: "siung", isStaple: false },
  { slug: "bawang-bombay", name: "Bawang bombay", category: "Sayur", unit: "buah", isStaple: false },
  { slug: "cabai-merah", name: "Cabai merah", category: "Sayur", unit: "buah", isStaple: false },
  { slug: "cabai-rawit", name: "Cabai rawit", category: "Sayur", unit: "buah", isStaple: false },
  { slug: "daun-bawang", name: "Daun bawang", category: "Sayur", unit: "batang", isStaple: false },
  { slug: "tomat-merah", name: "Tomat merah", category: "Sayur", unit: "buah", isStaple: false },
  { slug: "kol", name: "Kol", category: "Sayur", unit: "gram", isStaple: false },
  { slug: "tauge", name: "Tauge", category: "Sayur", unit: "gram", isStaple: false },
  { slug: "kangkung", name: "Kangkung", category: "Sayur", unit: "ikat", isStaple: false },
  { slug: "kacang-panjang", name: "Kacang panjang", category: "Sayur", unit: "gram", isStaple: false },
  { slug: "labu-siam", name: "Labu siam", category: "Sayur", unit: "buah", isStaple: false },
  { slug: "timun", name: "Timun", category: "Sayur", unit: "buah", isStaple: false },
  { slug: "wortel", name: "Wortel", category: "Sayur", unit: "buah", isStaple: false },
  { slug: "seledri", name: "Seledri", category: "Sayur", unit: "batang", isStaple: false },
  { slug: "daun-salam", name: "Daun salam", category: "Sayur", unit: "lembar", isStaple: false },
  { slug: "serai", name: "Serai", category: "Sayur", unit: "batang", isStaple: false },
  { slug: "daun-jeruk", name: "Daun jeruk", category: "Sayur", unit: "lembar", isStaple: false },
  { slug: "lengkuas", name: "Lengkuas", category: "Sayur", unit: "cm", isStaple: false },
  { slug: "jahe", name: "Jahe", category: "Sayur", unit: "cm", isStaple: false },
  { slug: "kunyit", name: "Kunyit", category: "Sayur", unit: "cm", isStaple: false },
  { slug: "kemiri", name: "Kemiri", category: "Sayur", unit: "butir", isStaple: false },
  { slug: "ketumbar", name: "Ketumbar", category: "Sayur", unit: "sdt", isStaple: false },
  { slug: "terasi", name: "Terasi", category: "Sayur", unit: "sdt", isStaple: false },
  { slug: "jeruk-nipis", name: "Jeruk nipis", category: "Sayur", unit: "buah", isStaple: false },
  { slug: "jeruk-limau", name: "Jeruk limau", category: "Sayur", unit: "buah", isStaple: false },
  { slug: "daun-pandan", name: "Daun pandan", category: "Sayur", unit: "lembar", isStaple: false },
  // Buah
  { slug: "pisang", name: "Pisang kepok", category: "Buah", unit: "buah", isStaple: false },
  // Santan & olahan
  { slug: "santan-kelapa", name: "Santan kelapa", category: "Santan & Olahan", unit: "ml", isStaple: false },
  { slug: "kacang-tanah", name: "Kacang tanah", category: "Santan & Olahan", unit: "gram", isStaple: false },
  { slug: "gula-merah", name: "Gula merah", category: "Santan & Olahan", unit: "gram", isStaple: false },
  { slug: "kecap-manis", name: "Kecap manis", category: "Santan & Olahan", unit: "sdm", isStaple: false },
  { slug: "saus-tiram", name: "Saus tiram", category: "Santan & Olahan", unit: "sdm", isStaple: false },
  { slug: "bawang-goreng", name: "Bawang goreng", category: "Santan & Olahan", unit: "sdm", isStaple: false },
  { slug: "kerupuk", name: "Kerupuk", category: "Santan & Olahan", unit: "keping", isStaple: false },
  // Bumbu dasar
  { slug: "garam", name: "Garam", category: "Bumbu Dasar", unit: "sdt", isStaple: true },
  { slug: "gula-pasir", name: "Gula pasir", category: "Bumbu Dasar", unit: "sdt", isStaple: true },
  { slug: "minyak-goreng", name: "Minyak goreng", category: "Bumbu Dasar", unit: "ml", isStaple: true },
  { slug: "air", name: "Air", category: "Bumbu Dasar", unit: "ml", isStaple: true },
  { slug: "merica-bubuk", name: "Merica bubuk", category: "Bumbu Dasar", unit: "sdt", isStaple: true },
];

export const seedIngredients: IngredientOption[] = ingredientInputs.map((item, index) => ({
  ...item,
  id: ingredientId(index),
}));

export type SeedRecipeIngredient = {
  ingredient: string;
  amount: string;
  unit: string;
  optional?: boolean;
  note?: string;
};

export type SeedRecipe = {
  id: string;
  slug: string;
  title: string;
  description: string;
  region: string;
  category: string;
  difficulty: string;
  prepMinutes: number;
  cookMinutes: number;
  servings: number;
  calories: number;
  imageUrl: string | null;
  equipment?: string[];
  ingredients: SeedRecipeIngredient[];
  steps: string[];
};

const baseRecipeInputs: Omit<SeedRecipe, "id">[] = [
  {
    slug: "nasi-goreng-kampung",
    title: "Nasi Goreng Kampung",
    description:
      "Nasi goreng rumahan dengan aroma bawang dan kecap manis, siap dalam 15 menit. Resep penyelamat untuk nasi sisa semalam.",
    region: "Jawa",
    category: "Makanan Utama",
    difficulty: "Mudah",
    prepMinutes: 5,
    cookMinutes: 10,
    servings: 2,
    calories: 420,
    imageUrl: FOOD_IMAGES.nasiGoreng,
    ingredients: [
      { ingredient: "nasi-putih", amount: "2", unit: "porsi", note: "nasi dingin lebih baik" },
      { ingredient: "telur-ayam", amount: "2", unit: "butir" },
      { ingredient: "bawang-merah", amount: "4", unit: "siung" },
      { ingredient: "bawang-putih", amount: "2", unit: "siung" },
      { ingredient: "cabai-rawit", amount: "5", unit: "buah", optional: true },
      { ingredient: "daun-bawang", amount: "1", unit: "batang" },
      { ingredient: "kecap-manis", amount: "2", unit: "sdm" },
      { ingredient: "minyak-goreng", amount: "2", unit: "sdm" },
      { ingredient: "garam", amount: "1/2", unit: "sdt" },
      { ingredient: "merica-bubuk", amount: "1/4", unit: "sdt" },
      { ingredient: "kerupuk", amount: "2", unit: "keping", optional: true },
    ],
    steps: [
      "Haluskan bawang merah, bawang putih, dan cabai rawit dengan sedikit garam.",
      "Panaskan minyak, tumis bumbu halus sampai harum dan matang.",
      "Sisihkan bumbu ke pinggir wajan, buat orak-arik telur hingga setengah matang.",
      "Masukkan nasi dingin, kecap manis, merica, lalu aduk cepat dengan api besar.",
      "Tambahkan daun bawang, koreksi rasa, dan sajikan dengan kerupuk.",
    ],
  },
  {
    slug: "rendang-daging-sapi",
    title: "Rendang Daging Sapi",
    description:
      "Rendang kering khas Minang dengan 12 bumbu, dimasak perlahan sampai kuah menyusut dan bumbu menghitam. Sabar adalah bahan utamanya.",
    region: "Sumatra",
    category: "Makanan Utama",
    difficulty: "Sulit",
    prepMinutes: 25,
    cookMinutes: 150,
    servings: 6,
    calories: 380,
    imageUrl: FOOD_IMAGES.rendang,
    ingredients: [
      { ingredient: "daging-sapi", amount: "1.000", unit: "gram", note: "potong 4 cm" },
      { ingredient: "santan-kelapa", amount: "800", unit: "ml" },
      { ingredient: "bawang-merah", amount: "12", unit: "siung" },
      { ingredient: "bawang-putih", amount: "6", unit: "siung" },
      { ingredient: "cabai-merah", amount: "200", unit: "gram" },
      { ingredient: "serai", amount: "2", unit: "batang", note: "geprek" },
      { ingredient: "daun-jeruk", amount: "5", unit: "lembar" },
      { ingredient: "daun-salam", amount: "3", unit: "lembar" },
      { ingredient: "lengkuas", amount: "3", unit: "cm" },
      { ingredient: "jahe", amount: "2", unit: "cm" },
      { ingredient: "kunyit", amount: "2", unit: "cm" },
      { ingredient: "kemiri", amount: "4", unit: "butir" },
      { ingredient: "ketumbar", amount: "1", unit: "sdt" },
      { ingredient: "gula-merah", amount: "1", unit: "sdm" },
      { ingredient: "garam", amount: "1", unit: "sdt" },
    ],
    steps: [
      "Haluskan bawang merah, bawang putih, cabai, lengkuas, jahe, kunyit, kemiri, dan ketumbar.",
      "Rebus santan bersama bumbu halus, serai, daun jeruk, dan daun salam sambil diaduk agar tidak pecah.",
      "Masukkan daging sapi, masak dengan api sedang sampai santan mengeluarkan minyak.",
      "Kecilkan api, tambahkan gula merah dan garam, lanjutkan memasak 2 jam sambil sesekali diaduk.",
      "Setelah kuah menyusut dan bumbu menghitam, matikan api dan diamkan 15 menit sebelum disajikan.",
    ],
  },
  {
    slug: "sate-ayam-bumbu-kacang",
    title: "Sate Ayam Bumbu Kacang",
    description:
      "Sate ayam manis gurih dengan saus kacang yang kental. Bisa dibakar di teflon kalau tidak ada arang.",
    region: "Jawa",
    category: "Makanan Utama",
    difficulty: "Sedang",
    prepMinutes: 30,
    cookMinutes: 20,
    servings: 4,
    calories: 310,
    imageUrl: FOOD_IMAGES.sate,
    ingredients: [
      { ingredient: "daging-ayam", amount: "500", unit: "gram", note: "potong dadu" },
      { ingredient: "kacang-tanah", amount: "150", unit: "gram", note: "goreng" },
      { ingredient: "kecap-manis", amount: "3", unit: "sdm" },
      { ingredient: "bawang-putih", amount: "4", unit: "siung" },
      { ingredient: "bawang-merah", amount: "5", unit: "siung" },
      { ingredient: "cabai-merah", amount: "3", unit: "buah" },
      { ingredient: "gula-merah", amount: "1", unit: "sdm" },
      { ingredient: "jeruk-limau", amount: "2", unit: "buah" },
      { ingredient: "minyak-goreng", amount: "2", unit: "sdm" },
      { ingredient: "garam", amount: "1/2", unit: "sdt" },
      { ingredient: "bawang-goreng", amount: "1", unit: "sdm", optional: true },
    ],
    steps: [
      "Rendam potongan ayam dengan kecap manis, bawang putih halus, dan perasan jeruk limau selama 20 menit.",
      "Haluskan kacang tanah goreng, bawang merah, cabai, dan gula merah, lalu masak dengan sedikit air hingga kental.",
      "Tusuk ayam, bakar sambil diolesi sisa bumbu rendaman sampai matang merata.",
      "Sajikan sate dengan saus kacang, kecap manis, dan taburan bawang goreng.",
    ],
  },
  {
    slug: "gado-gado-jakarta",
    title: "Gado-Gado Jakarta",
    description:
      "Salad sayur rebus khas Betawi dengan saus kacang hangat. Lengkap, mengenyangkan, dan bisa disiapkan lebih cepat dengan sayur sisa.",
    region: "Jakarta",
    category: "Makanan Utama",
    difficulty: "Sedang",
    prepMinutes: 20,
    cookMinutes: 20,
    servings: 3,
    calories: 350,
    imageUrl: FOOD_IMAGES.gadoGado,
    ingredients: [
      { ingredient: "tahu-putih", amount: "1", unit: "papan" },
      { ingredient: "tempe-kedelai", amount: "1", unit: "papan" },
      { ingredient: "kacang-tanah", amount: "150", unit: "gram" },
      { ingredient: "tauge", amount: "100", unit: "gram" },
      { ingredient: "kangkung", amount: "1", unit: "ikat" },
      { ingredient: "kol", amount: "150", unit: "gram" },
      { ingredient: "kentang", amount: "200", unit: "gram" },
      { ingredient: "telur-ayam", amount: "3", unit: "butir" },
      { ingredient: "timun", amount: "1", unit: "buah" },
      { ingredient: "bawang-putih", amount: "3", unit: "siung" },
      { ingredient: "cabai-merah", amount: "2", unit: "buah" },
      { ingredient: "gula-merah", amount: "2", unit: "sdm" },
      { ingredient: "jeruk-limau", amount: "1", unit: "buah", optional: true },
      { ingredient: "kerupuk", amount: "3", unit: "keping", optional: true },
    ],
    steps: [
      "Rebus kentang, telur, kangkung, kol, dan tauge secara terpisah lalu tiriskan.",
      "Goreng tahu dan tempe sampai kecoklatan, potong sesuai selera.",
      "Ulek kacang tanah goreng bersama bawang putih, cabai, gula merah, dan garam, encerkan dengan air hangat.",
      "Tata sayur dan protein di piring, siram saus kacang, lalu lengkapi dengan kerupuk.",
    ],
  },
  {
    slug: "soto-ayam-lamongan",
    title: "Soto Ayam Lamongan",
    description:
      "Kuah kuning bening beraroma serai dengan suwiran ayam, bihun, dan koya. Hangat dan ringan untuk makan siang.",
    region: "Jawa Timur",
    category: "Berkuah",
    difficulty: "Sedang",
    prepMinutes: 20,
    cookMinutes: 40,
    servings: 4,
    calories: 280,
    imageUrl: FOOD_IMAGES.soto,
    ingredients: [
      { ingredient: "daging-ayam", amount: "500", unit: "gram" },
      { ingredient: "kunyit", amount: "3", unit: "cm" },
      { ingredient: "serai", amount: "1", unit: "batang" },
      { ingredient: "daun-jeruk", amount: "4", unit: "lembar" },
      { ingredient: "daun-salam", amount: "2", unit: "lembar" },
      { ingredient: "kol", amount: "150", unit: "gram" },
      { ingredient: "tauge", amount: "100", unit: "gram" },
      { ingredient: "telur-ayam", amount: "2", unit: "butir" },
      { ingredient: "seledri", amount: "2", unit: "batang" },
      { ingredient: "bawang-merah", amount: "6", unit: "siung" },
      { ingredient: "bawang-putih", amount: "4", unit: "siung" },
      { ingredient: "kemiri", amount: "3", unit: "butir" },
      { ingredient: "bihun", amount: "50", unit: "gram", optional: true },
      { ingredient: "jeruk-nipis", amount: "1", unit: "buah" },
      { ingredient: "bawang-goreng", amount: "1", unit: "sdm", optional: true },
      { ingredient: "garam", amount: "1", unit: "sdt" },
    ],
    steps: [
      "Rebus ayam dengan 1,5 liter air hingga empuk, angkat ayam dan sisihkan kaldunya.",
      "Haluskan bawang merah, bawang putih, kunyit, dan kemiri lalu tumis bersama serai, daun jeruk, dan daun salam.",
      "Masukkan tumisan bumbu ke kaldu, bumbui garam dan merica, didihkan kembali.",
      "Suwir ayam, seduh bihun, dan rebus telur.",
      "Tata kol, tauge, bihun, telur, dan ayam suwir di mangkuk, siram kuah panas, beri seledri, bawang goreng, dan perasan jeruk nipis.",
    ],
  },
  {
    slug: "ayam-bakar-kecap",
    title: "Ayam Bakar Kecap",
    description:
      "Ayam ungkep manis lalu dibakar hingga mengkilap. Bumbunya cuma enam bahan dan hasilnya selalu habis.",
    region: "Jawa",
    category: "Makanan Utama",
    difficulty: "Sedang",
    prepMinutes: 15,
    cookMinutes: 30,
    servings: 3,
    calories: 320,
    imageUrl: FOOD_IMAGES.ayamBakar,
    ingredients: [
      { ingredient: "daging-ayam", amount: "600", unit: "gram" },
      { ingredient: "kecap-manis", amount: "4", unit: "sdm" },
      { ingredient: "bawang-merah", amount: "5", unit: "siung" },
      { ingredient: "bawang-putih", amount: "4", unit: "siung" },
      { ingredient: "ketumbar", amount: "1", unit: "sdt" },
      { ingredient: "jeruk-nipis", amount: "1", unit: "buah" },
      { ingredient: "gula-merah", amount: "1", unit: "sdm" },
      { ingredient: "cabai-rawit", amount: "4", unit: "buah", optional: true },
      { ingredient: "garam", amount: "1/2", unit: "sdt" },
      { ingredient: "minyak-goreng", amount: "1", unit: "sdm" },
    ],
    steps: [
      "Lumuri ayam dengan perasan jeruk nipis dan garam, diamkan 10 menit.",
      "Tumis bumbu halus bawang merah, bawang putih, dan ketumbar, tambahkan kecap manis dan gula merah.",
      "Masukkan ayam dan sedikit air, ungkep dengan api kecil sampai kuah meresap.",
      "Bakar ayam di atas teflon atau arang sambil diolesi sisa bumbu sampai kecoklatan.",
    ],
  },
  {
    slug: "tempe-orek-manis",
    title: "Tempe Orek Manis",
    description:
      "Tempe garing berbalut kecap manis dan cabai. Lauk penyelamat makan siang yang cuma butuh 15 menit.",
    region: "Jawa",
    category: "Lauk Pendamping",
    difficulty: "Mudah",
    prepMinutes: 5,
    cookMinutes: 15,
    servings: 3,
    calories: 180,
    imageUrl: FOOD_IMAGES.tempe,
    ingredients: [
      { ingredient: "tempe-kedelai", amount: "2", unit: "papan" },
      { ingredient: "kecap-manis", amount: "3", unit: "sdm" },
      { ingredient: "bawang-merah", amount: "4", unit: "siung" },
      { ingredient: "bawang-putih", amount: "2", unit: "siung" },
      { ingredient: "cabai-merah", amount: "3", unit: "buah" },
      { ingredient: "lengkuas", amount: "2", unit: "cm" },
      { ingredient: "daun-salam", amount: "2", unit: "lembar" },
      { ingredient: "gula-merah", amount: "1", unit: "sdm" },
      { ingredient: "minyak-goreng", amount: "3", unit: "sdm" },
      { ingredient: "garam", amount: "1/4", unit: "sdt" },
    ],
    steps: [
      "Potong tempe memanjang, goreng setengah kering lalu tiriskan.",
      "Tumis bawang merah, bawang putih, cabai, lengkuas, dan daun salam sampai harum.",
      "Masukkan tempe, kecap manis, gula merah, dan sedikit air.",
      "Masak sampai bumbu mengental dan menempel pada tempe.",
    ],
  },
  {
    slug: "tumis-kangkung-terasi",
    title: "Tumis Kangkung Terasi",
    description:
      "Kangkung renyah dengan terasi bakar yang wangi. Cukup 10 menit, cocok jadi pendamping nasi hangat.",
    region: "Lainnya",
    category: "Lauk Pendamping",
    difficulty: "Mudah",
    prepMinutes: 5,
    cookMinutes: 8,
    servings: 3,
    calories: 90,
    imageUrl: FOOD_IMAGES.tumis,
    ingredients: [
      { ingredient: "kangkung", amount: "2", unit: "ikat" },
      { ingredient: "terasi", amount: "1", unit: "sdt" },
      { ingredient: "bawang-merah", amount: "4", unit: "siung" },
      { ingredient: "bawang-putih", amount: "2", unit: "siung" },
      { ingredient: "cabai-rawit", amount: "8", unit: "buah" },
      { ingredient: "saus-tiram", amount: "1", unit: "sdm", optional: true },
      { ingredient: "minyak-goreng", amount: "2", unit: "sdm" },
      { ingredient: "garam", amount: "1/4", unit: "sdt" },
      { ingredient: "gula-pasir", amount: "1/2", unit: "sdt" },
    ],
    steps: [
      "Petik kangkung, cuci bersih, tiriskan.",
      "Tumis bawang merah, bawang putih, cabai, dan terasi sampai wangi.",
      "Masukkan kangkung, aduk cepat dengan api besar.",
      "Bumbui garam, gula, dan saus tiram, masak 2 menit lalu angkat agar tetap renyah.",
    ],
  },
  {
    slug: "sayur-lodeh-labu-siam",
    title: "Sayur Lodeh Labu Siam",
    description:
      "Sayur bersantan ringan berisi labu siam, kacang panjang, dan tempe. Comfort food rumahan yang menyehatkan.",
    region: "Jawa",
    category: "Berkuah",
    difficulty: "Mudah",
    prepMinutes: 15,
    cookMinutes: 25,
    servings: 4,
    calories: 240,
    imageUrl: FOOD_IMAGES.lodeh,
    ingredients: [
      { ingredient: "labu-siam", amount: "2", unit: "buah" },
      { ingredient: "kacang-panjang", amount: "150", unit: "gram" },
      { ingredient: "tempe-kedelai", amount: "1", unit: "papan" },
      { ingredient: "santan-kelapa", amount: "500", unit: "ml" },
      { ingredient: "bawang-merah", amount: "5", unit: "siung" },
      { ingredient: "bawang-putih", amount: "3", unit: "siung" },
      { ingredient: "daun-salam", amount: "2", unit: "lembar" },
      { ingredient: "lengkuas", amount: "2", unit: "cm" },
      { ingredient: "cabai-merah", amount: "2", unit: "buah", optional: true },
      { ingredient: "garam", amount: "1", unit: "sdt" },
      { ingredient: "gula-pasir", amount: "1/2", unit: "sdt" },
    ],
    steps: [
      "Potong labu siam, kacang panjang, dan tempe sesuai selera.",
      "Tumis bawang merah, bawang putih, lengkuas, dan daun salam sampai harum.",
      "Masukkan sayur dan tempe, tuang sedikit air, masak sampai setengah empuk.",
      "Tambahkan santan, garam, dan gula, masak dengan api kecil sambil diaduk agar santan tidak pecah.",
    ],
  },
  {
    slug: "pisang-goreng-crispy",
    title: "Pisang Goreng Crispy",
    description:
      "Pisang kepok manis dengan balutan tepung renyah. Camilan sore paling gampang dengan bahan yang hampir selalu ada.",
    region: "Lainnya",
    category: "Camilan",
    difficulty: "Mudah",
    prepMinutes: 10,
    cookMinutes: 15,
    servings: 4,
    calories: 210,
    imageUrl: FOOD_IMAGES.pisangGoreng,
    ingredients: [
      { ingredient: "pisang", amount: "6", unit: "buah" },
      { ingredient: "tepung-terigu", amount: "150", unit: "gram" },
      { ingredient: "tepung-beras", amount: "50", unit: "gram" },
      { ingredient: "gula-pasir", amount: "2", unit: "sdm" },
      { ingredient: "air", amount: "200", unit: "ml" },
      { ingredient: "garam", amount: "1/4", unit: "sdt" },
      { ingredient: "minyak-goreng", amount: "500", unit: "ml" },
    ],
    steps: [
      "Campur tepung terigu, tepung beras, gula, garam, dan air hingga menjadi adonan licin.",
      "Kupas pisang dan belah memanjang.",
      "Celupkan pisang ke adonan, goreng dalam minyak panas sampai keemasan.",
      "Tiriskan di tisu dapur dan sajikan selagi hangat.",
    ],
  },
  {
    slug: "kolak-pisang",
    title: "Kolak Pisang",
    description:
      "Takjil klasik berkuah santan dan gula merah dengan wangi pandan. Enak disantap hangat maupun dingin.",
    region: "Lainnya",
    category: "Hidangan Manis",
    difficulty: "Mudah",
    prepMinutes: 10,
    cookMinutes: 25,
    servings: 5,
    calories: 190,
    imageUrl: FOOD_IMAGES.kolak,
    ingredients: [
      { ingredient: "pisang", amount: "6", unit: "buah" },
      { ingredient: "santan-kelapa", amount: "600", unit: "ml" },
      { ingredient: "gula-merah", amount: "150", unit: "gram" },
      { ingredient: "daun-pandan", amount: "2", unit: "lembar" },
      { ingredient: "air", amount: "300", unit: "ml" },
      { ingredient: "garam", amount: "1/4", unit: "sdt" },
    ],
    steps: [
      "Didihkan air bersama gula merah dan daun pandan hingga gula larut.",
      "Masukkan pisang yang sudah dipotong, masak 10 menit.",
      "Tuang santan dan sejumput garam, aduk perlahan agar tidak pecah.",
      "Masak sampai pisang empuk dan kuah sedikit mengental, angkat.",
    ],
  },
  {
    slug: "bihun-goreng-jawa",
    title: "Bihun Goreng Jawa",
    description:
      "Bihun gurih manis dengan sayur dan telur, cocok untuk sarapan atau bekal. Bahan-bahannya fleksibel.",
    region: "Jawa",
    category: "Makanan Utama",
    difficulty: "Mudah",
    prepMinutes: 10,
    cookMinutes: 15,
    servings: 3,
    calories: 330,
    imageUrl: FOOD_IMAGES.bihun,
    ingredients: [
      { ingredient: "bihun", amount: "200", unit: "gram" },
      { ingredient: "telur-ayam", amount: "2", unit: "butir" },
      { ingredient: "kol", amount: "100", unit: "gram" },
      { ingredient: "wortel", amount: "1", unit: "buah" },
      { ingredient: "bawang-putih", amount: "3", unit: "siung" },
      { ingredient: "bawang-merah", amount: "3", unit: "siung" },
      { ingredient: "kecap-manis", amount: "2", unit: "sdm" },
      { ingredient: "seledri", amount: "1", unit: "batang", optional: true },
      { ingredient: "merica-bubuk", amount: "1/4", unit: "sdt" },
      { ingredient: "minyak-goreng", amount: "2", unit: "sdm" },
      { ingredient: "garam", amount: "1/2", unit: "sdt" },
    ],
    steps: [
      "Rendam bihun dengan air hangat sampai lunak, tiriskan.",
      "Tumis bawang merah dan bawang putih sampai harum, masukkan telur dan orak-arik.",
      "Masukkan kol dan wortel, masak sampai layu.",
      "Tambahkan bihun, kecap manis, garam, dan merica, aduk rata dengan api besar.",
      "Taburi seledri sebelum diangkat.",
    ],
  },
];

// Resep tambahan menjaga katalog demo memenuhi target MVP minimal 35 resep.
// Semua resep memakai bahan dari kamus terstandar.
const extraRecipeInputs: CompactRecipe[] = [
  ["telur-balado", "Telur Balado", "Telur rebus dengan sambal merah pedas manis.", "Sumatra", "Lauk Pendamping", "Mudah", 10, 20, 3, 220, ["telur-ayam", "cabai-merah", "bawang-merah", "tomat-merah", "gula-pasir", "garam"], ["Rebus telur, kupas, lalu goreng sebentar.", "Haluskan cabai, bawang, dan tomat lalu tumis sampai matang.", "Masukkan telur, gula, dan garam; aduk sampai bumbu meresap."]],
  ["perkedel-kentang", "Perkedel Kentang", "Perkedel kentang lembut dengan telur dan bawang.", "Jawa", "Lauk Pendamping", "Mudah", 20, 15, 4, 180, ["kentang", "telur-ayam", "bawang-merah", "bawang-putih", "seledri", "garam", "merica-bubuk", "minyak-goreng"], ["Goreng atau kukus kentang lalu haluskan.", "Campur kentang dengan bawang, seledri, garam, dan merica.", "Bentuk bulat, celupkan ke telur, lalu goreng sampai keemasan."]],
  ["tahu-gejrot", "Tahu Gejrot", "Tahu goreng dengan kuah gula merah dan cabai.", "Jawa Barat", "Lauk Pendamping", "Mudah", 10, 10, 2, 160, ["tahu-putih", "bawang-merah", "cabai-rawit", "gula-merah", "air", "garam"], ["Potong tahu lalu goreng sampai berkulit.", "Ulek bawang, cabai, gula merah, dan garam.", "Tuang air hangat, aduk, lalu siramkan ke tahu."]],
  ["tahu-tempe-bacem", "Tahu Tempe Bacem", "Tahu dan tempe manis gurih yang meresap.", "Jawa", "Lauk Pendamping", "Mudah", 15, 30, 4, 210, ["tahu-putih", "tempe-kedelai", "gula-merah", "bawang-merah", "bawang-putih", "daun-salam", "air", "garam"], ["Susun tahu dan tempe dalam panci.", "Masukkan bumbu, gula merah, air, dan daun salam.", "Ungkep sampai air menyusut lalu goreng atau panggang sebentar."]],
  ["sambal-goreng-kentang", "Sambal Goreng Kentang", "Kentang renyah berbumbu cabai dan tomat.", "Jawa", "Lauk Pendamping", "Sedang", 15, 25, 4, 240, ["kentang", "cabai-merah", "bawang-merah", "bawang-putih", "tomat-merah", "gula-merah", "garam", "minyak-goreng"], ["Potong dan goreng kentang sampai matang.", "Tumis bumbu halus sampai harum dan berminyak.", "Masukkan kentang, gula merah, dan garam; aduk rata."]],
  ["sayur-asem", "Sayur Asem", "Sayur kuah asam segar dengan bahan sederhana.", "Jawa", "Berkuah", "Mudah", 15, 25, 4, 120, ["kacang-panjang", "labu-siam", "jagung", "tomat-merah", "bawang-merah", "gula-merah", "garam"], ["Potong semua sayuran.", "Didihkan air bersama bawang dan gula merah.", "Masukkan sayur bertahap, bumbui, dan masak sampai empuk."]],
  ["sop-ayam-sayur", "Sop Ayam Sayur", "Sop ayam hangat dengan wortel dan kentang.", "Lainnya", "Berkuah", "Mudah", 20, 35, 4, 230, ["daging-ayam", "kentang", "wortel", "kol", "bawang-putih", "seledri", "garam", "merica-bubuk"], ["Rebus ayam sampai kaldunya gurih.", "Masukkan kentang dan wortel sampai setengah empuk.", "Tambahkan kol, seledri, garam, dan merica lalu sajikan."]],
  ["capcay-kuah", "Capcay Kuah", "Campuran sayur warna-warni dalam kuah gurih.", "Lainnya", "Berkuah", "Mudah", 15, 15, 3, 150, ["wortel", "kol", "tauge", "kembang-kol", "telur-ayam", "bawang-putih", "saus-tiram", "garam"], ["Potong dan cuci semua sayuran.", "Tumis bawang putih lalu masukkan telur.", "Tambahkan sayur, air, saus tiram, dan garam; masak sebentar."]],
  ["tumis-tauge-tahu", "Tumis Tauge Tahu", "Tumis cepat yang hemat dan cocok untuk anak kos.", "Lainnya", "Lauk Pendamping", "Mudah", 10, 8, 2, 130, ["tauge", "tahu-putih", "bawang-putih", "cabai-rawit", "saus-tiram", "garam", "minyak-goreng"], ["Potong tahu lalu goreng sebentar.", "Tumis bawang putih dan cabai.", "Masukkan tauge, tahu, saus tiram, dan garam; aduk cepat."]],
  ["telur-dadar-padang", "Telur Dadar Padang", "Telur dadar tebal dengan bawang dan cabai.", "Sumatra", "Lauk Pendamping", "Mudah", 10, 10, 2, 250, ["telur-ayam", "bawang-merah", "cabai-merah", "daun-bawang", "garam", "minyak-goreng"], ["Kocok telur dengan bawang, cabai, daun bawang, dan garam.", "Panaskan minyak agak banyak.", "Tuang telur, masak kedua sisi sampai tebal dan kecokelatan."]],
  ["nasi-goreng-terasi", "Nasi Goreng Terasi", "Nasi sisa dengan aroma terasi dan cabai.", "Jawa", "Makanan Utama", "Mudah", 5, 10, 2, 400, ["nasi-putih", "telur-ayam", "terasi", "bawang-merah", "bawang-putih", "cabai-rawit", "garam", "minyak-goreng"], ["Haluskan bawang, cabai, dan terasi.", "Tumis bumbu sampai harum.", "Masukkan telur dan nasi, aduk sampai rata dan panas."]],
  ["mie-goreng-jawa", "Mi Goreng Jawa", "Mi goreng rumahan dengan sayur dan telur.", "Jawa", "Makanan Utama", "Mudah", 10, 15, 2, 360, ["bihun", "telur-ayam", "kol", "wortel", "bawang-putih", "kecap-manis", "garam", "minyak-goreng"], ["Rendam bihun sampai lunak lalu tiriskan.", "Tumis bawang dan orak-arik telur.", "Masukkan sayur, bihun, kecap, dan garam; aduk sampai matang."]],
  ["bubur-ayam-sederhana", "Bubur Ayam Sederhana", "Bubur nasi lembut dengan suwiran ayam dan bawang goreng.", "Jawa", "Makanan Utama", "Mudah", 10, 40, 3, 280, ["nasi-putih", "daging-ayam", "daun-bawang", "seledri", "bawang-goreng", "garam", "air"], ["Rebus nasi dengan air sampai menjadi bubur.", "Rebus ayam, suwir, dan bumbui kaldunya.", "Sajikan bubur dengan ayam, seledri, daun bawang, dan bawang goreng."]],
  ["udang-balado", "Udang Balado", "Udang segar dengan sambal balado merah.", "Sumatra", "Makanan Utama", "Sedang", 15, 15, 3, 260, ["udang", "cabai-merah", "bawang-merah", "bawang-putih", "tomat-merah", "jeruk-nipis", "garam", "minyak-goreng"], ["Bersihkan udang dan lumuri jeruk nipis.", "Tumis bumbu halus sampai matang.", "Masukkan udang dan garam, masak sampai berubah warna."]],
  ["ikan-asam-manis", "Ikan Asam Manis", "Ikan goreng dengan saus tomat asam manis.", "Lainnya", "Makanan Utama", "Sedang", 15, 20, 3, 300, ["udang", "tomat-merah", "bawang-bombay", "bawang-putih", "gula-pasir", "jeruk-nipis", "garam", "minyak-goreng"], ["Bumbui dan goreng bahan protein sampai matang.", "Tumis bawang dan tomat sampai menjadi saus.", "Tambahkan gula, jeruk nipis, dan garam; siramkan ke protein."]],
  ["sambal-matah-telur", "Telur Sambal Matah", "Telur ceplok dengan sambal matah segar.", "Bali & Nusa Tenggara", "Lauk Pendamping", "Mudah", 10, 10, 2, 230, ["telur-ayam", "bawang-merah", "cabai-rawit", "daun-jeruk", "jeruk-nipis", "minyak-goreng", "garam"], ["Goreng telur sesuai tingkat kematangan.", "Iris bawang, cabai, dan daun jeruk.", "Campur irisan dengan jeruk nipis, garam, dan minyak panas; sajikan di atas telur."]],
  ["ayam-suwir-kemangi", "Ayam Suwir Kemangi", "Ayam suwir pedas wangi untuk lauk nasi.", "Jawa", "Lauk Pendamping", "Mudah", 15, 25, 3, 240, ["daging-ayam", "cabai-merah", "bawang-merah", "bawang-putih", "tomat-merah", "daun-jeruk", "garam", "minyak-goreng"], ["Rebus ayam sampai matang lalu suwir.", "Tumis bumbu halus dengan daun jeruk.", "Masukkan ayam, garam, dan sedikit air; masak sampai bumbu meresap."]],
  ["kari-ayam-sederhana", "Kari Ayam Sederhana", "Kari ayam santan dengan rempah rumahan.", "Sumatra", "Berkuah", "Sedang", 20, 35, 4, 340, ["daging-ayam", "santan-kelapa", "kentang", "bawang-merah", "bawang-putih", "kunyit", "serai", "garam"], ["Tumis bumbu halus sampai harum.", "Masukkan ayam dan aduk sampai berubah warna.", "Tuang santan, tambahkan kentang dan garam, masak sampai empuk."]],
  ["tumis-kacang-panjang", "Tumis Kacang Panjang", "Kacang panjang tumis bawang yang praktis.", "Lainnya", "Lauk Pendamping", "Mudah", 10, 10, 3, 110, ["kacang-panjang", "bawang-merah", "bawang-putih", "cabai-rawit", "saus-tiram", "garam", "minyak-goreng"], ["Potong kacang panjang.", "Tumis bawang dan cabai sampai harum.", "Masukkan kacang, saus tiram, dan garam; masak hingga renyah."]],
  ["bakwan-sayur", "Bakwan Sayur", "Gorengan sayur renyah untuk camilan sore.", "Lainnya", "Camilan", "Mudah", 15, 15, 4, 190, ["tepung-terigu", "kol", "wortel", "daun-bawang", "telur-ayam", "garam", "air", "minyak-goreng"], ["Iris kol, wortel, dan daun bawang.", "Campur tepung, telur, air, dan garam.", "Masukkan sayur, goreng sesendok demi sesendok sampai renyah."]],
  ["martabak-telur-mini", "Martabak Telur Mini", "Martabak telur praktis dengan kulit tepung.", "Jawa", "Camilan", "Sedang", 20, 20, 3, 280, ["tepung-terigu", "telur-ayam", "daun-bawang", "bawang-merah", "garam", "minyak-goreng"], ["Buat adonan kulit dari tepung, air, garam, dan minyak.", "Isi dengan telur, daun bawang, dan bawang merah.", "Lipat dan goreng sampai kulit kecokelatan."]],
  ["serabi-tepung-beras", "Serabi Tepung Beras", "Kue serabi lembut dengan aroma santan.", "Jawa Barat", "Camilan", "Sedang", 20, 25, 6, 210, ["tepung-beras", "santan-kelapa", "gula-merah", "daun-pandan", "garam"], ["Campur tepung beras, santan, dan sedikit garam.", "Diamkan adonan sampai ringan.", "Masak di wajan kecil, sajikan dengan kuah gula merah pandan."]],
  ["bubur-sumsum", "Bubur Sumsum", "Bubur lembut tepung beras dengan kuah gula merah.", "Jawa", "Hidangan Manis", "Mudah", 10, 20, 4, 180, ["tepung-beras", "santan-kelapa", "gula-merah", "daun-pandan", "garam"], ["Larutkan tepung beras dengan santan.", "Masak sambil diaduk sampai mengental.", "Rebus gula merah dengan pandan, lalu sajikan bersama bubur."]],
  ["es-pisang-santan", "Es Pisang Santan", "Pisang manis dengan santan dan gula merah.", "Lainnya", "Hidangan Manis", "Mudah", 10, 15, 4, 200, ["pisang", "santan-kelapa", "gula-merah", "daun-pandan", "air", "garam"], ["Potong pisang sesuai selera.", "Rebus gula merah, air, dan pandan.", "Masukkan pisang, tuang santan, dan masak perlahan."]],
  ["klepon-pisang", "Pisang Kukus Gula Merah", "Pisang kukus sederhana dengan saus gula merah.", "Lainnya", "Hidangan Manis", "Mudah", 10, 15, 3, 170, ["pisang", "gula-merah", "santan-kelapa", "garam"], ["Kukus pisang sampai empuk.", "Rebus gula merah dengan sedikit air sampai larut.", "Sajikan pisang dengan saus gula merah dan santan gurih."]],
  ["keripik-singkong", "Keripik Singkong", "Keripik singkong renyah dengan bahan utama yang mudah ditemukan.", "Jawa", "Camilan", "Mudah", 10, 15, 4, 180, ["singkong", "minyak-goreng", "garam"], ["Kupas dan iris singkong setipis mungkin.", "Rendam irisan singkong dalam air garam lalu tiriskan.", "Goreng sampai kuning keemasan dan renyah, lalu tiriskan."]],
];

type CompactRecipe = [string, string, string, string, string, string, number, number, number, number, string[], string[]];
const compactToRecipe = (item: CompactRecipe): Omit<SeedRecipe, "id"> => {
  const [slug, title, description, region, category, difficulty, prepMinutes, cookMinutes, servings, calories, ingredientSlugs, steps] = item;
  return {
    slug,
    title,
    description,
    region,
    category,
    difficulty,
    prepMinutes,
    cookMinutes,
    servings,
    calories,
    // Tanpa foto yang sesuai, lebih jujur tampil placeholder daripada
    // foto hidangan lain yang sama untuk 26 resep.
    imageUrl: null,
    equipment: ["wajan"],
    ingredients: ingredientSlugs.map((ingredient) => ({ ingredient, amount: "secukupnya", unit: "" })),
    steps,
  };
};

// These two aliases keep the seed source readable while preserving the same
// normalized ingredient/step shape used by the original recipes.
const normalizedExtraRecipeInputs = extraRecipeInputs.map(compactToRecipe);
const recipeInputs = [...baseRecipeInputs, ...normalizedExtraRecipeInputs];

export const seedRecipes: SeedRecipe[] = recipeInputs.map((recipe, index) => ({
  ...recipe,
  id: recipeId(index),
}));

export const seedRecipeCount = seedRecipes.length;
export const seedIngredientCount = seedIngredients.length;
