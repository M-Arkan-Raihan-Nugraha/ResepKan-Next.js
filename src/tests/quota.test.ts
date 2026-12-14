/**
 * Unit tests untuk src/lib/quota.ts
 * Jalankan: npx vitest run src/__tests__/quota.test.ts
 */
import { describe, it, expect, beforeEach, vi } from "vitest";

// ── Mock drizzle db & hasDatabase ──────────────────────────────────────────
vi.mock("@/db", () => ({
  hasDatabase: false,
  db: {},
  disableDatabase: vi.fn(),
}));

// Import setelah mock agar mock aktif
const { nextResetAt, consumeUserQuota, checkGuestQuota, recordGuestGeneration, refundUserQuota } =
  await import("@/lib/quota");

// ── nextResetAt ─────────────────────────────────────────────────────────────
describe("nextResetAt", () => {
  it("mengembalikan string ISO date di masa depan", () => {
    const reset = nextResetAt();
    expect(typeof reset).toBe("string");
    expect(new Date(reset).getTime()).toBeGreaterThan(Date.now());
  });

  it("reset tidak lebih dari 24 jam ke depan", () => {
    const reset = nextResetAt();
    const diff = new Date(reset).getTime() - Date.now();
    expect(diff).toBeLessThanOrEqual(24 * 60 * 60 * 1000 + 1000); // +1s toleransi
  });
});

// ── consumeUserQuota (mode no-database / fallback) ───────────────────────
describe("consumeUserQuota — no-database mode", () => {
  it("selalu allowed=true saat tidak ada database", async () => {
    const result = await consumeUserQuota("user-uuid-123");
    expect(result.allowed).toBe(true);
    if (result.allowed) {
      expect(result.remaining).toBe(2);
    }
  });
});

// ── checkGuestQuota (mode no-database / fallback) ────────────────────────
describe("checkGuestQuota — no-database mode", () => {
  it("selalu allowed=true saat tidak ada database", async () => {
    const result = await checkGuestQuota("device-123", "ip-hash-abc");
    expect(result.allowed).toBe(true);
  });
});

// ── recordGuestGeneration (mode no-database / fallback) ──────────────────
describe("recordGuestGeneration — no-database mode", () => {
  it("mengembalikan UUID valid saat tidak ada database", async () => {
    const id = await recordGuestGeneration({
      deviceId: "device-123",
      ipHash: "ip-hash-abc",
      payload: { title: "Test" },
    });
    expect(typeof id).toBe("string");
    expect(id).toMatch(/^[0-9a-f-]{36}$/i);
  });
});

// ── refundUserQuota (mode no-database) ────────────────────────────────────
describe("refundUserQuota — no-database mode", () => {
  it("tidak melempar error saat tidak ada database", async () => {
    await expect(refundUserQuota("user-uuid-123")).resolves.toBeUndefined();
  });
});

describe("isUnlimitedQuotaUser", () => {
  it("tidak ada email unlimited bila env kosong (tanpa default admin@example.com)", async () => {
    const previous = process.env.UNLIMITED_QUOTA_EMAILS;
    delete process.env.UNLIMITED_QUOTA_EMAILS;
    try {
      const { isUnlimitedQuotaUser } = await import("@/lib/quota");
      expect(isUnlimitedQuotaUser("admin@example.com")).toBe(false);
      expect(isUnlimitedQuotaUser(null)).toBe(false);
    } finally {
      if (previous !== undefined) process.env.UNLIMITED_QUOTA_EMAILS = previous;
    }
  });

  it("hanya email yang terdaftar di env yang unlimited", async () => {
    const previous = process.env.UNLIMITED_QUOTA_EMAILS;
    process.env.UNLIMITED_QUOTA_EMAILS = "kan@example.com, lain@example.com";
    try {
      const { isUnlimitedQuotaUser } = await import("@/lib/quota");
      expect(isUnlimitedQuotaUser("Kan@Example.com")).toBe(true);
      expect(isUnlimitedQuotaUser("admin@example.com")).toBe(false);
    } finally {
      if (previous === undefined) delete process.env.UNLIMITED_QUOTA_EMAILS;
      else process.env.UNLIMITED_QUOTA_EMAILS = previous;
    }
  });
});
