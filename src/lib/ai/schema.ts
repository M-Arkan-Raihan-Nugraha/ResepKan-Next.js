import type { RecipeAI } from "./types";
import { canonicalIngredient, normalizeIngredient } from "../matching";

export const RECIPE_CATEGORIES = [
  "Makanan Utama",
  "Lauk Pendamping",
  "Berkuah",
  "Camilan",
  "Hidangan Manis",
] as const;

export const RECIPE_DIFFICULTIES = ["Mudah", "Sedang", "Sulit"] as const;

/** JSON Schema dipakai untuk Groq strict structured outputs & Gemini responseJsonSchema. */
export const RECIPE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "title",
    "summary",
    "cook_time_minutes",
    "servings",
    "category",
    "difficulty",
    "ingredients",
    "steps",
    "cooking_tip",
  ],
  properties: {
    title: { type: "string", minLength: 3, maxLength: 80 },
    summary: { type: "string", minLength: 20, maxLength: 240 },
    cook_time_minutes: { type: "integer", minimum: 5, maximum: 180 },
    servings: { type: "integer", minimum: 1, maximum: 8 },
    category: { type: "string", enum: RECIPE_CATEGORIES },
    difficulty: { type: "string", enum: RECIPE_DIFFICULTIES },
    ingredients: {
      type: "array",
      minItems: 3,
      maxItems: 15,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "amount", "is_staple"],
        properties: {
          name: { type: "string", minLength: 1, maxLength: 80 },
          amount: { type: "string", minLength: 1, maxLength: 40 },
          is_staple: { type: "boolean" },
        },
      },
    },
    steps: {
      type: "array",
      minItems: 3,
      maxItems: 12,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["step", "instruction"],
        properties: {
          step: { type: "integer", minimum: 1 },
          instruction: { type: "string", minLength: 10, maxLength: 400 },
        },
      },
    },
    cooking_tip: { type: "string", minLength: 10, maxLength: 240 },
  },
} as const;

type AllowedIngredients = {
  selected: Set<string>;
  staples: Set<string>;
  /** Seluruh nama bahan katalog; dipakai memeriksa teks langkah. */
  catalog?: Set<string>;
};

type ValidationResult =
  | { ok: true; data: RecipeAI }
  | { ok: false; error: string };

function fail(error: string): ValidationResult {
  return { ok: false, error };
}

function isString(value: unknown, min: number, max: number): value is string {
  return typeof value === "string" && value.trim().length >= min && value.trim().length <= max;
}

/**
 * Validasi bentuk JSON + adherence bahan.
 * Bahan non-staple wajib persis salah satu bahan yang dipilih user.
 */
export function validateRecipePayload(value: unknown, allowed: AllowedIngredients): ValidationResult {
  if (!value || typeof value !== "object" || Array.isArray(value)) return fail("Output AI bukan objek JSON.");
  const v = value as Record<string, unknown>;

  if (!isString(v.title, 3, 80)) return fail("Judul resep tidak valid.");
  if (!isString(v.summary, 20, 240)) return fail("Deskripsi resep tidak valid.");
  if (typeof v.cook_time_minutes !== "number" || !Number.isInteger(v.cook_time_minutes) || v.cook_time_minutes < 5 || v.cook_time_minutes > 180) {
    return fail("Estimasi waktu masak tidak valid.");
  }
  if (typeof v.servings !== "number" || !Number.isInteger(v.servings) || v.servings < 1 || v.servings > 8) {
    return fail("Jumlah porsi tidak valid.");
  }
  if (typeof v.category !== "string" || !RECIPE_CATEGORIES.includes(v.category as (typeof RECIPE_CATEGORIES)[number])) {
    return fail("Kategori resep tidak valid.");
  }
  if (typeof v.difficulty !== "string" || !RECIPE_DIFFICULTIES.includes(v.difficulty as (typeof RECIPE_DIFFICULTIES)[number])) {
    return fail("Tingkat kesulitan tidak valid.");
  }
  if (!Array.isArray(v.ingredients) || v.ingredients.length < 3 || v.ingredients.length > 15) {
    return fail("Jumlah bahan harus 3–15.");
  }
  if (!Array.isArray(v.steps) || v.steps.length < 3 || v.steps.length > 12) {
    return fail("Jumlah langkah harus 3–12.");
  }
  if (!isString(v.cooking_tip, 10, 240)) return fail("Tips memasak tidak valid.");

  // Nama bahan dibandingkan secara kanonis agar alias yang wajar
  // ("telur", "ayam", "kecap") tidak menggagalkan resep yang benar.
  const selectedCanonical = new Set(
    Array.from(allowed.selected, (name) => canonicalIngredient(name)),
  );
  const staplesCanonical = new Set(
    Array.from(allowed.staples, (name) => canonicalIngredient(name)),
  );

  const seen = new Set<string>();
  const usedSelected = new Set<string>();
  const normalizedIngredients: RecipeAI["ingredients"] = [];
  for (const item of v.ingredients) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return fail("Format bahan tidak valid.");
    const line = item as Record<string, unknown>;
    if (!isString(line.name, 1, 80)) return fail("Nama bahan tidak valid.");
    if (!isString(line.amount, 1, 40)) return fail("Takaran bahan tidak valid.");
    if (typeof line.is_staple !== "boolean") return fail("Flag bumbu dasar tidak valid.");

    const name = canonicalIngredient(line.name);
    if (seen.has(name)) return fail(`Bahan duplikat: ${line.name}`);
    seen.add(name);

    if (line.is_staple) {
      if (!staplesCanonical.has(name) && !selectedCanonical.has(name)) {
        return fail(`Bumbu dasar tidak tersedia: ${line.name}`);
      }
    } else if (!selectedCanonical.has(name) && !staplesCanonical.has(name)) {
      return fail(`Bahan tidak dipilih user: ${line.name}`);
    }
    if (selectedCanonical.has(name)) usedSelected.add(name);
    normalizedIngredients.push({
      name,
      amount: (line.amount as string).trim(),
      is_staple: line.is_staple,
    });
  }

  // Resep harus benar-benar berbasis bahan pilihan: minimal separuhnya
  // terpakai (bila user memilih lebih dari satu bahan non-staple).
  const selectedNonStaple = Array.from(selectedCanonical).filter(
    (name) => !staplesCanonical.has(name),
  );
  if (selectedNonStaple.length > 1) {
    const required = Math.ceil(selectedNonStaple.length / 2);
    const used = selectedNonStaple.filter((name) => usedSelected.has(name)).length;
    if (used < required) {
      return fail(
        `Resep hanya memakai ${used} dari ${selectedNonStaple.length} bahan pilihan; pakai minimal ${required} bahan pilihan.`,
      );
    }
  }

  for (let index = 0; index < v.steps.length; index += 1) {
    const item = v.steps[index];
    if (!item || typeof item !== "object" || Array.isArray(item)) return fail("Format langkah tidak valid.");
    const line = item as Record<string, unknown>;
    if (line.step !== index + 1) return fail("Nomor langkah harus berurutan.");
    if (!isString(line.instruction, 10, 400)) return fail("Instruksi langkah tidak valid.");
  }

  const serialized = JSON.stringify(v);
  if (/https?:\/\/|www\.|<[^>]+>/i.test(serialized)) return fail("Output AI mengandung URL/HTML.");

  // Teks langkah & tips tidak boleh menyebut bahan katalog yang tidak
  // ada di daftar bahan resep / pilihan user / bumbu dasar.
  if (allowed.catalog && allowed.catalog.size > 0) {
    const stepText = normalizeIngredient(
      [
        ...(v.steps as Array<Record<string, unknown>>).map((step) => String(step.instruction)),
        String(v.cooking_tip),
      ].join(" "),
    );
    const paddedText = ` ${stepText} `;
    for (const catalogName of allowed.catalog) {
      const canonical = canonicalIngredient(catalogName);
      if (canonical.length < 4) continue;
      if (seen.has(canonical) || selectedCanonical.has(canonical) || staplesCanonical.has(canonical)) {
        continue;
      }
      // Lewati nama yang merupakan bagian dari bahan yang diizinkan
      // (mis. "bawang" di dalam "bawang merah" yang dipilih).
      const partOfAllowed = Array.from(seen).some(
        (name) => name.includes(canonical) || canonical.includes(name),
      );
      if (partOfAllowed) continue;
      if (paddedText.includes(` ${canonical} `)) {
        return fail(`Langkah menyebut bahan yang tidak dipilih: ${catalogName}`);
      }
    }
  }

  return {
    ok: true,
    data: { ...(v as RecipeAI), ingredients: normalizedIngredients },
  };
}
