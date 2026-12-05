import type { RecipeAI } from "./types";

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
};

type ValidationResult =
  | { ok: true; data: RecipeAI }
  | { ok: false; error: string };

function normalizeName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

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

  const seen = new Set<string>();
  for (const item of v.ingredients) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return fail("Format bahan tidak valid.");
    const line = item as Record<string, unknown>;
    if (!isString(line.name, 1, 80)) return fail("Nama bahan tidak valid.");
    if (!isString(line.amount, 1, 40)) return fail("Takaran bahan tidak valid.");
    if (typeof line.is_staple !== "boolean") return fail("Flag bumbu dasar tidak valid.");

    const name = normalizeName(line.name);
    if (seen.has(name)) return fail(`Bahan duplikat: ${line.name}`);
    seen.add(name);

    if (line.is_staple) {
      if (!allowed.staples.has(name) && !allowed.selected.has(name)) {
        return fail(`Bumbu dasar tidak tersedia: ${line.name}`);
      }
    } else if (!allowed.selected.has(name) && !allowed.staples.has(name)) {
      return fail(`Bahan tidak dipilih user: ${line.name}`);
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

  return { ok: true, data: v as RecipeAI };
}
