import { describe, it, expect, beforeEach } from "vitest";
import { signGenerationToken, verifyGenerationToken } from "@/lib/generation-token";
import type { RecipeAI } from "@/lib/ai/types";

const recipe: RecipeAI = {
  title: "Tumis Telur Tahu",
  summary: "Masakan rumahan cepat dan gurih dengan bahan sederhana.",
  cook_time_minutes: 15,
  servings: 2,
  category: "Lauk Pendamping",
  difficulty: "Mudah",
  ingredients: [
    { name: "telur ayam", amount: "2 butir", is_staple: false },
    { name: "tahu putih", amount: "4 buah", is_staple: false },
    { name: "garam", amount: "1/2 sdt", is_staple: true },
  ],
  steps: [
    { step: 1, instruction: "Potong dadu tahu putih." },
    { step: 2, instruction: "Panaskan minyak, tumis hingga harum." },
    { step: 3, instruction: "Masukkan telur, aduk hingga matang." },
  ],
  cooking_tip: "Gunakan api sedang agar tahu tidak hancur.",
};

describe("generation token", () => {
  beforeEach(() => {
    process.env.GENERATION_SIGNING_SECRET = "test-secret";
  });

  it("token valid untuk user yang sama", () => {
    const token = signGenerationToken(recipe, "mock", "user-1");
    expect(token).toBeTruthy();
    const verified = verifyGenerationToken(token, "user-1");
    expect(verified?.recipe.title).toBe(recipe.title);
    expect(verified?.model).toBe("mock");
    expect(verified?.jti).toBeTruthy();
  });

  it("token ditolak untuk user lain", () => {
    const token = signGenerationToken(recipe, "mock", "user-1");
    expect(verifyGenerationToken(token, "user-2")).toBeNull();
  });

  it("token yang diubah isinya ditolak", () => {
    const token = signGenerationToken(recipe, "mock", "user-1")!;
    const [body, signature] = token.split(".");
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    payload.recipe.title = "Resep Karangan Client";
    const forged = `${Buffer.from(JSON.stringify(payload)).toString("base64url")}.${signature}`;
    expect(verifyGenerationToken(forged, "user-1")).toBeNull();
  });

  it("payload mentah / token kosong ditolak", () => {
    expect(verifyGenerationToken(null, "user-1")).toBeNull();
    expect(verifyGenerationToken({ recipe }, "user-1")).toBeNull();
    expect(verifyGenerationToken("bukan-token", "user-1")).toBeNull();
  });
});
