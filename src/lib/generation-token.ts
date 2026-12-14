import { createHmac, randomUUID, timingSafeEqual } from "crypto";
import type { RecipeAI } from "./ai/types";

/**
 * Token hasil generate untuk user login.
 *
 * Resep hasil AI ditandatangani server (HMAC-SHA256) dan terikat ke user
 * yang meng-generate, sehingga /api/recipes/save hanya menerima resep yang
 * benar-benar dihasilkan server — bukan payload karangan client yang
 * melewati kuota generate. Token berlaku 24 jam; `jti` dipakai sebagai
 * penanda slug agar save berulang tidak membuat duplikat.
 */

export type GenerationTokenPayload = {
  recipe: RecipeAI;
  model: string;
  jti: string;
  tokensIn?: number;
  tokensOut?: number;
  promptHash?: string;
};

type SignedPayload = GenerationTokenPayload & {
  userId: string;
  exp: number;
};

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

function signingSecret(): string | null {
  return (
    process.env.GENERATION_SIGNING_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.DATABASE_URL ||
    null
  );
}

function sign(body: string, secret: string): string {
  return createHmac("sha256", secret).update(body).digest("base64url");
}

export function signGenerationToken(
  recipe: RecipeAI,
  model: string,
  userId: string,
  audit: { tokensIn?: number; tokensOut?: number; promptHash?: string } = {},
): string | null {
  const secret = signingSecret();
  if (!secret) return null;
  const payload: SignedPayload = {
    recipe,
    model,
    ...audit,
    jti: randomUUID(),
    userId,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${body}.${sign(body, secret)}`;
}

export function verifyGenerationToken(
  token: unknown,
  userId: string,
): GenerationTokenPayload | null {
  const secret = signingSecret();
  if (!secret || typeof token !== "string") return null;
  const [body, signature, ...rest] = token.split(".");
  if (!body || !signature || rest.length > 0) return null;

  const expected = sign(body, secret);
  const given = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) return null;

  let payload: SignedPayload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SignedPayload;
  } catch {
    return null;
  }
  if (payload.userId !== userId) return null;
  if (typeof payload.exp !== "number" || payload.exp < Date.now()) return null;
  if (!payload.recipe || typeof payload.jti !== "string") return null;
  return {
    recipe: payload.recipe,
    model: payload.model,
    jti: payload.jti,
    tokensIn: payload.tokensIn,
    tokensOut: payload.tokensOut,
    promptHash: payload.promptHash,
  };
}
