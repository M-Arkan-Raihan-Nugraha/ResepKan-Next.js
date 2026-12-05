import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;
export let hasDatabase = Boolean(databaseUrl);

/** Menonaktifkan koneksi database untuk request berikutnya setelah kegagalan. */
export function disableDatabase(): void {
  hasDatabase = false;
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl ?? "postgresql://demo:demo@127.0.0.1:1/demo",
    connectionTimeoutMillis: 1500,
    ssl: databaseUrl && !databaseUrl.includes("sslmode=disable") ? { rejectUnauthorized: false } : undefined,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);
