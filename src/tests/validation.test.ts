/**
 * Unit tests untuk validateRecipePayload (src/lib/ai/schema.ts)
 * Jalankan: npx vitest run src/__tests__/validation.test.ts
 */
import { describe, it, expect } from "vitest";
import { validateRecipePayload } from "@/lib/ai/schema";

const ALLOWED = {
  selected: new Set(["ayam", "tomat", "bawang merah", "cabai"]),
  staples: new Set(["garam", "minyak goreng", "gula", "air"]),
};

const VALID_RECIPE = {
  title: "Ayam Tomat Pedas",
  summary: "Resep ayam tomat yang lezat dan mudah dibuat di rumah sehari-hari.",
  cook_time_minutes: 20,
  servings: 2,
  category: "Makanan Utama",
  difficulty: "Mudah",
  ingredients: [
    { name: "Ayam", amount: "250 gram", is_staple: false },
    { name: "Tomat", amount: "2 buah", is_staple: false },
    { name: "Bawang Merah", amount: "5 siung", is_staple: false },
    { name: "Garam", amount: "1 sdt", is_staple: true },
  ],
  steps: [
    { step: 1, instruction: "Potong ayam menjadi potongan kecil dan cuci bersih." },
    { step: 2, instruction: "Tumis bawang merah dan tomat hingga harum dan layu." },
    { step: 3, instruction: "Masukkan ayam, bumbui dengan garam, masak hingga matang." },
  ],
  cooking_tip: "Gunakan api sedang agar ayam matang merata dan tidak gosong.",
};

describe("validateRecipePayload — sukses", () => {
  it("menerima payload valid", () => {
    const result = validateRecipePayload(VALID_RECIPE, ALLOWED);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.title).toBe("Ayam Tomat Pedas");
    }
  });
});

describe("validateRecipePayload — gagal format", () => {
  it("tolak null", () => {
    const result = validateRecipePayload(null, ALLOWED);
    expect(result.ok).toBe(false);
  });

  it("tolak array", () => {
    const result = validateRecipePayload([], ALLOWED);
    expect(result.ok).toBe(false);
  });

  it("tolak judul terlalu pendek", () => {
    const result = validateRecipePayload({ ...VALID_RECIPE, title: "AB" }, ALLOWED);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("Judul");
  });

  it("tolak cook_time_minutes = 0", () => {
    const result = validateRecipePayload({ ...VALID_RECIPE, cook_time_minutes: 0 }, ALLOWED);
    expect(result.ok).toBe(false);
  });

  it("tolak kategori tidak valid", () => {
    const result = validateRecipePayload({ ...VALID_RECIPE, category: "Jajanan Pasar" }, ALLOWED);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("Kategori");
  });

  it("tolak kurang dari 3 bahan", () => {
    const result = validateRecipePayload(
      { ...VALID_RECIPE, ingredients: VALID_RECIPE.ingredients.slice(0, 2) },
      ALLOWED,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("3–15");
  });

  it("tolak kurang dari 3 langkah", () => {
    const result = validateRecipePayload(
      { ...VALID_RECIPE, steps: VALID_RECIPE.steps.slice(0, 2) },
      ALLOWED,
    );
    expect(result.ok).toBe(false);
  });
});

describe("validateRecipePayload — keamanan bahan", () => {
  it("tolak bahan non-staple yang tidak dipilih user", () => {
    const result = validateRecipePayload(
      {
        ...VALID_RECIPE,
        ingredients: [
          ...VALID_RECIPE.ingredients,
          { name: "Daging Sapi", amount: "200g", is_staple: false }, // tidak di allowed.selected
        ],
      },
      ALLOWED,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("tidak dipilih user");
  });

  it("tolak bumbu dasar yang tidak valid", () => {
    const result = validateRecipePayload(
      {
        ...VALID_RECIPE,
        ingredients: [
          ...VALID_RECIPE.ingredients,
          { name: "Kecap Manis", amount: "1 sdm", is_staple: true }, // tidak di allowed.staples
        ],
      },
      ALLOWED,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("tidak tersedia");
  });

  it("tolak output yang mengandung URL", () => {
    const result = validateRecipePayload(
      {
        ...VALID_RECIPE,
        cooking_tip: "Lihat tips di https://example.com untuk info lebih lanjut ya.",
      },
      ALLOWED,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("URL");
  });

  it("tolak nomor langkah tidak berurutan", () => {
    const result = validateRecipePayload(
      {
        ...VALID_RECIPE,
        steps: [
          { step: 1, instruction: "Siapkan semua bahan yang akan digunakan untuk memasak." },
          { step: 3, instruction: "Langkah lompat — nomor urut salah dan tidak benar." }, // harusnya step 2
          { step: 3, instruction: "Masak hingga matang dan sajikan dengan nasi hangat." },
        ],
      },
      ALLOWED,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("berurutan");
  });
});

describe("validateRecipePayload — rate-limit module", () => {
  it("rateLimit mengizinkan request pertama", async () => {
    const { rateLimit } = await import("@/lib/rate-limit");
    const result = rateLimit("test-key-unique-1", { limit: 5, windowMs: 60_000 });
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(4);
  });

  it("rateLimit memblokir setelah melebihi limit", async () => {
    const { rateLimit } = await import("@/lib/rate-limit");
    const key = "test-key-unique-block";
    for (let i = 0; i < 3; i++) rateLimit(key, { limit: 3, windowMs: 60_000 });
    const blocked = rateLimit(key, { limit: 3, windowMs: 60_000 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });
});

describe("validateRecipePayload — kepatuhan bahan Fase 3", () => {
  it("menerima alias bahan dan menormalisasi namanya", () => {
    const recipe = {
      ...VALID_RECIPE,
      ingredients: [
        { name: "Daging Ayam", amount: "250 gram", is_staple: false },
        { name: "Tomat", amount: "2 buah", is_staple: false },
        { name: "Garam", amount: "1 sdt", is_staple: true },
      ],
    };
    const allowed = {
      selected: new Set(["daging ayam", "tomat"]),
      staples: new Set(["garam"]),
    };
    const result = validateRecipePayload(recipe, allowed);
    expect(result.ok).toBe(true);
  });

  it("menolak resep yang memakai terlalu sedikit bahan pilihan", () => {
    const recipe = {
      ...VALID_RECIPE,
      ingredients: [
        { name: "Ayam", amount: "250 gram", is_staple: false },
        { name: "Garam", amount: "1 sdt", is_staple: true },
      ],
    };
    const result = validateRecipePayload(recipe, ALLOWED);
    expect(result.ok).toBe(false);
  });

  it("menolak langkah yang menyebut bahan katalog di luar pilihan", () => {
    const recipe = {
      ...VALID_RECIPE,
      steps: [
        { step: 1, instruction: "Tumis bawang putih hingga harum dan matang." },
        { step: 2, instruction: "Masukkan ayam dan tomat, masak hingga matang." },
        { step: 3, instruction: "Bumbui dengan garam, aduk rata, lalu sajikan." },
      ],
    };
    const result = validateRecipePayload(recipe, {
      ...ALLOWED,
      catalog: new Set(["ayam", "tomat", "bawang merah", "bawang putih", "garam"]),
    });
    expect(result.ok).toBe(false);
  });
});
