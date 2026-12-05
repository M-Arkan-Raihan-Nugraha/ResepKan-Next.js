/**
 * Rate limiter sederhana berbasis in-memory token bucket.
 * Cocok untuk Next.js single-instance dev/edge. Di produksi multi-instance,
 * ganti dengan Redis atau middleware Vercel Edge.
 *
 * Contoh pemakaian:
 *   const result = rateLimit(`save:${ip}`, { limit: 10, windowMs: 60_000 });
 *   if (!result.allowed) return jsonError("Terlalu banyak permintaan.", 429);
 */

type Bucket = { count: number; resetAt: number };

const store = new Map<string, Bucket>();

/** Bersihkan bucket yang sudah kedaluwarsa setiap 5 menit agar tidak memory leak. */
let lastCleanup = Date.now();
function maybeCleanup() {
  const now = Date.now();
  if (now - lastCleanup < 5 * 60 * 1000) return;
  lastCleanup = now;
  for (const [key, bucket] of store.entries()) {
    if (bucket.resetAt < now) store.delete(key);
  }
}

export interface RateLimitOptions {
  /** Jumlah request maksimum dalam satu window. */
  limit: number;
  /** Panjang window dalam milidetik. */
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

/**
 * Periksa dan catat satu request terhadap key yang diberikan.
 * @param key - Identifier unik (mis. `"save:${ip}"` atau `"fav:${userId}"`).
 */
export function rateLimit(key: string, options: RateLimitOptions): RateLimitResult {
  maybeCleanup();
  const now = Date.now();
  let bucket = store.get(key);

  if (!bucket || bucket.resetAt <= now) {
    // Window baru: mulai dari 1 (request saat ini).
    bucket = { count: 1, resetAt: now + options.windowMs };
    store.set(key, bucket);
    return { allowed: true, remaining: options.limit - 1, resetAt: bucket.resetAt };
  }

  if (bucket.count >= options.limit) {
    return { allowed: false, remaining: 0, resetAt: bucket.resetAt };
  }

  bucket.count += 1;
  return { allowed: true, remaining: options.limit - bucket.count, resetAt: bucket.resetAt };
}
