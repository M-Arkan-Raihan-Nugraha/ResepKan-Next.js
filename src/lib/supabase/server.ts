import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseConfig } from "./config";

/**
 * Helper koneksi Supabase untuk Server Component / Route Handler / Server Action.
 * Cookie sesi Auth ditulis lewat adapter `cookies()` milik Next.js.
 */
export async function getSupabaseServerClient() {
  const config = getSupabaseConfig();
  if (!config) return null;

  const cookieStore = await cookies();

  return createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Dipanggil dari Server Component (read-only). Middleware akan
          // menyegarkan sesi, jadi aman untuk diabaikan.
        }
      },
    },
  });
}
