import { randomUUID } from "crypto";
import { and, count, eq, sql } from "drizzle-orm";
import { db, hasDatabase } from "@/db";
import { guestGenerations, profiles } from "@/db/schema";

export type UserQuotaResult =
  | { allowed: true; remaining: number; resetAt: string }
  | { allowed: false; remaining: 0; resetAt: string };

export type GuestQuotaResult =
  | { allowed: true }
  | { allowed: false; reason: "LOGIN_REQUIRED" | "QUOTA_EXCEEDED" };

export function isUnlimitedQuotaUser(email?: string | null): boolean {
  if (!email) return false;
  const raw = process.env.UNLIMITED_QUOTA_EMAILS ?? "";
  const allowed = new Set(
    raw
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean),
  );
  return allowed.has(email.trim().toLowerCase());
}

export function nextResetAt(): string {
  const now = new Date();
  const jakartaMinutes = now.getUTCHours() * 60 + now.getUTCMinutes() + 7 * 60;
  const minutesUntilMidnight = 24 * 60 - (jakartaMinutes % (24 * 60));
  return new Date(now.getTime() + minutesUntilMidnight * 60 * 1000).toISOString();
}

async function ensureProfile(userId: string): Promise<void> {
  await db.insert(profiles).values({ id: userId }).onConflictDoNothing();
}

/**
 * Reservasi kuota login secara atomik.
 * Increment dilakukan sebelum panggilan AI; kalau AI gagal, panggil refundUserQuota().
 */
export async function consumeUserQuota(userId: string): Promise<UserQuotaResult> {
  if (!hasDatabase) return { allowed: true, remaining: 2, resetAt: nextResetAt() };
  await ensureProfile(userId);

  const result = await db.execute(sql`
    update public.profiles p
    set daily_ai_count = case
          when p.last_ai_reset_at < (now() at time zone 'Asia/Jakarta')::date then 1
          else p.daily_ai_count + 1
        end,
        last_ai_reset_at = (now() at time zone 'Asia/Jakarta')::date,
        updated_at = now()
    where p.id = ${userId}
      and (
        p.last_ai_reset_at < (now() at time zone 'Asia/Jakarta')::date
        or p.daily_ai_count < 3
      )
    returning p.daily_ai_count, p.last_ai_reset_at
  `);

  const rows = (result as unknown as { rows: Array<{ daily_ai_count: number }> }).rows;
  const row = rows[0];
  if (!row) return { allowed: false, remaining: 0, resetAt: nextResetAt() };
  return {
    allowed: true,
    remaining: Math.max(0, 3 - Number(row.daily_ai_count)),
    resetAt: nextResetAt(),
  };
}

export async function refundUserQuota(userId: string): Promise<void> {
  if (!hasDatabase) return;
  await db.execute(sql`
    update public.profiles
    set daily_ai_count = greatest(0, daily_ai_count - 1),
        updated_at = now()
    where id = ${userId}
  `);
}

/** Guest: 1x seumur device + maksimal 5x/hari per IP. */
export async function checkGuestQuota(deviceId: string, ipHash: string): Promise<GuestQuotaResult> {
  if (!hasDatabase) return { allowed: true };

  const existing = await db
    .select({ id: guestGenerations.id })
    .from(guestGenerations)
    .where(eq(guestGenerations.deviceId, deviceId))
    .limit(1);
  if (existing.length > 0) return { allowed: false, reason: "LOGIN_REQUIRED" };

  const [row] = await db
    .select({ value: count() })
    .from(guestGenerations)
    .where(
      and(
        eq(guestGenerations.ipHash, ipHash),
        sql`${guestGenerations.createdAt} >= now() - interval '1 day'`,
      ),
    );
  if (Number(row?.value ?? 0) >= 5) return { allowed: false, reason: "QUOTA_EXCEEDED" };
  return { allowed: true };
}

export async function recordGuestGeneration(input: {
  deviceId: string;
  ipHash: string;
  payload: unknown;
}): Promise<string | null> {
  if (!hasDatabase) return randomUUID();
  // Perform an atomic insertion: ensure no race condition for the unique deviceId.
  // Use a transaction that first checks for existence, then inserts if absent.
  return await db.transaction(async (tx) => {
    // Check if a generation already exists for this device (unique constraint).
    const existing = await tx
      .select({ id: guestGenerations.id })
      .from(guestGenerations)
      .where(eq(guestGenerations.deviceId, input.deviceId))
      .limit(1);
    if (existing.length > 0) {
      // Already recorded, return null to indicate no new record.
      return null;
    }
    // Insert new record (onConflictDoNothing untuk mencegah race condition antar transaksi paralel).
    const [row] = await tx
      .insert(guestGenerations)
      .values({ deviceId: input.deviceId, ipHash: input.ipHash, payload: input.payload })
      .onConflictDoNothing({ target: guestGenerations.deviceId })
      .returning({ id: guestGenerations.id });
    return row?.id ?? null;
  });
}

/** Batas global generate per hari (kill switch biaya AI). 0 = nonaktif. */
export function globalDailyCap(): number {
  const value = Number(process.env.AI_GLOBAL_DAILY_CAP ?? 90);
  return Number.isFinite(value) && value >= 0 ? Math.floor(value) : 90;
}

/**
 * Perkiraan total generate hari ini (Asia/Jakarta) dari data yang sudah ada:
 * jumlah kuota user login yang terpakai hari ini + generate tamu hari ini.
 * Tanpa tabel baru; race antar-request paralel bisa melampaui cap sedikit,
 * tetapi cukup sebagai rem biaya. Akun unlimited tidak tercatat di sini.
 */
export async function checkGlobalDailyCap(): Promise<{ allowed: boolean; used: number; cap: number }> {
  const cap = globalDailyCap();
  if (cap === 0 || !hasDatabase) return { allowed: true, used: 0, cap };
  const result = await db.execute(sql`
    select
      coalesce((select sum(daily_ai_count) from public.profiles
        where last_ai_reset_at = (now() at time zone 'Asia/Jakarta')::date), 0)::int as user_used,
      (select count(*) from public.guest_generations
        where created_at >= ((now() at time zone 'Asia/Jakarta')::date)::timestamp at time zone 'Asia/Jakarta')::int as guest_used
  `);
  const rows = (result as unknown as { rows: Array<{ user_used: number; guest_used: number }> }).rows;
  const used = Number(rows[0]?.user_used ?? 0) + Number(rows[0]?.guest_used ?? 0);
  return { allowed: used < cap, used, cap };
}
