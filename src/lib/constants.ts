export const APP_NAME = "ResepKan";
export const APP_TAGLINE = "Masak dari bahan yang sudah ada di dapur.";
export const APP_DESCRIPTION =
  "ResepKan membantu kamu memilih bahan di dapur, lalu menyusun resep masakan Indonesia lengkap dengan langkah memasak. Mobile-first, bisa dipasang seperti aplikasi.";

export const RECIPE_CATEGORIES = [
  "Makanan Utama",
  "Lauk Pendamping",
  "Berkuah",
  "Camilan",
  "Hidangan Manis",
] as const;

export const REGIONS = [
  "Sumatra",
  "Jawa",
  "Kalimantan",
  "Sulawesi",
  "Bali & Nusa Tenggara",
  "Maluku",
  "Papua",
] as const;

export const REGION_ALIASES: Record<string, readonly string[]> = {
  Sumatra: ["Sumatra"],
  Jawa: ["Jawa", "Jawa Timur", "Jakarta"],
  Kalimantan: ["Kalimantan"],
  Sulawesi: ["Sulawesi"],
  "Bali & Nusa Tenggara": ["Bali & Nusa Tenggara", "Bali", "Nusa Tenggara"],
  Maluku: ["Maluku"],
  Papua: ["Papua"],
  Nusantara: ["Nusantara"],
};

export const DIFFICULTIES = ["Mudah", "Sedang", "Sulit"] as const;

export const INGREDIENT_CATEGORIES = [
  "Karbohidrat",
  "Protein",
  "Sayur",
  "Bumbu",
  "Buah",
  "Santan & Olahan",
  "Bumbu Dasar",
  "Lainnya",
] as const;

export const INGREDIENT_CATEGORY_LABEL: Record<string, string> = {
  Karbohidrat: "Karbohidrat",
  Protein: "Protein",
  Sayur: "Sayur & rempah",
  Bumbu: "Bumbu",
  Buah: "Buah",
  "Santan & Olahan": "Santan & olahan",
  "Bumbu Dasar": "Bumbu dasar",
  Lainnya: "Lainnya",
};

export const MAX_COOK_MINUTES_OPTIONS = [15, 30, 60, 120] as const;

export const COMMON_PANTRY = [
  "nasi putih",
  "telur ayam",
  "bawang merah",
  "bawang putih",
  "cabai merah",
  "santan kelapa",
  "daging ayam",
  "tempe kedelai",
  "tahu putih",
  "kecap manis",
  "kangkung",
  "kol",
] as const;

export const PANTRY_STORAGE_KEY = "resepkan.pantry.v1";
export const VIEWER_COOKIE = "resepkan_uid";
export const MAX_COOK_MINUTES_DEFAULT = 120;
