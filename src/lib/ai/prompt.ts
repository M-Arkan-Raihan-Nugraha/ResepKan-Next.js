import type { GenerateInput } from "./types";

export const SYSTEM_PROMPT = `Kamu adalah koki Indonesia berpengalaman yang sangat patuh pada daftar bahan.
Buat satu resep HANYA dari bahan yang diberikan.
Aturan ketat:
- DILARANG keras menambah atau menyebut bahan apa pun di luar daftar "Bahan yang dipilih user" dan "Bumbu dasar yang tersedia" (jika diaktifkan), baik di daftar ingredients, di teks langkah (steps), maupun di cooking_tip.
- Contoh: jangan menulis bawang merah, bawang putih, cabai, kecap, daun bawang, atau bahan lain jika TIDAK ada di daftar.
- Field ingredients[].name WAJIB sama persis (identik) dengan nama bahan di daftar tanpa tambahan kata (mis. jangan tulis "telur ayam kocok" atau "bawang putih cincang", tulis nama persisnya lalu jelaskan cara potong/olah di steps).
- Jika Bumbu dasar dinonaktifkan, JANGAN memakai garam, gula, minyak goreng, air, atau merica sekalipun.
- Takaran realistis untuk jumlah porsi.
- Langkah jelas, aman, berurutan, dan dalam Bahasa Indonesia.
- Output HANYA JSON valid sesuai skema.`;

const SPICE_LABEL: Record<string, string> = {
  mild: "tidak pedas",
  medium: "sedang pedas",
  hot: "pedas",
};

const STYLE_LABEL: Record<string, string> = {
  hemat: "hemat / anak kos",
  protein: "tinggi protein",
  bebas: "bebas",
};

const DEFAULT_STAPLES = ["garam", "gula pasir", "gula merah", "minyak goreng", "air", "merica"];

export function buildRecipePrompt(input: GenerateInput, retryHint?: string): string {
  const selected = input.ingredients.filter((item) => !item.isStaple).map((item) => item.name);
  const selectedStaples = input.ingredients.filter((item) => item.isStaple).map((item) => item.name);
  const availableStaples = Array.from(
    new Set([...(input.staples && input.staples.length > 0 ? input.staples : DEFAULT_STAPLES), ...selectedStaples]),
  );
  const preferences = input.preferences;

  const lines = [
    "Bahan yang dipilih user (wajib jadi basis resep):",
    selected.length > 0 ? selected.map((name) => `- ${name}`).join("\n") : "- (tidak ada)",
    "",
    "Bumbu dasar yang tersedia:",
    input.includeStaples
      ? availableStaples.map((name) => `- ${name}`).join("\n")
      : "- TIDAK ADA (dilarang memakai garam, gula, minyak goreng, air, merica, atau bumbu dasar apa pun)",
    "",
    "Preferensi:",
    `- Tingkat pedas: ${preferences.spice ? SPICE_LABEL[preferences.spice] : "bebas"}`,
    `- Waktu maksimal: ${preferences.max_minutes ? `${preferences.max_minutes} menit` : "bebas"}`,
    `- Jumlah porsi: ${preferences.servings ? `${preferences.servings} porsi` : "bebas"}`,
    `- Tingkat kesulitan: ${preferences.difficulty ?? "bebas"}`,
    `- Gaya menu: ${preferences.style ? STYLE_LABEL[preferences.style] : "bebas"}`,
    `- Jenis hidangan: ${preferences.category ?? "bebas"}`,
    `- Alat masak yang tersedia: ${preferences.equipment ?? "bebas"}`,
    `- Cita rasa daerah: ${preferences.region ?? "bebas"}`,
    "",
    "Aturan wajib:",
    "1. Ikuti preferensi jenis hidangan, porsi, alat, dan daerah bila diisi. Jangan memakai alat yang tidak tersedia.",
    "2. Field ingredients[].name HARUS persis sama hurufnya dengan salah satu nama di daftar di atas (tanpa kurung atau kata tambahan).",
    "3. DILARANG menyebut atau menambahkan bahan lain di ingredients, steps, maupun cooking_tip yang tidak ada di daftar (termasuk bawang merah, bawang putih, kecap, cabai, dll. bila tidak tercantum).",
    "4. Pakai minimal separuh bahan pilihan user sebagai bahan utama resep.",
    "5. Kembalikan HANYA JSON sesuai skema.",
  ];

  if (retryHint) {
    lines.push("", `PERBAIKAN WAJIB (percobaan sebelumnya gagal): ${retryHint}. Perbaiki dan gunakan HANYA nama bahan persis dari daftar di atas.`);
  }

  return lines.join("\n");
}
