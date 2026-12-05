export type SupabaseConfig = {
  url: string;
  anonKey: string;
};

export const RECIPE_IMAGE_BUCKET = "recipe-images";

function clean(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/** Konfigurasi publik Supabase (aman dipakai di browser). */
export function getSupabaseConfig(): SupabaseConfig | null {
  const url = clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

/** Service role hanya untuk server (upload Storage / admin tasks). */
export function getSupabaseServiceConfig(): { url: string; serviceRoleKey: string } | null {
  const url = clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const serviceRoleKey = clean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !serviceRoleKey) return null;
  return { url, serviceRoleKey };
}

export function isSupabaseStorageConfigured(): boolean {
  return getSupabaseServiceConfig() !== null;
}

export function getSiteUrl(): string {
  return (
    clean(process.env.NEXT_PUBLIC_SITE_URL) ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")
  );
}
