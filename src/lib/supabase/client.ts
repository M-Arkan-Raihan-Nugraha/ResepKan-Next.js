"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config";

let browserClient: SupabaseClient | null = null;

/**
 * Helper koneksi Supabase untuk komponen client.
 * Mengembalikan `null` bila env belum diisi sehingga UI bisa tetap berjalan
 * dalam mode tamu (device viewer) tanpa crash.
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  const config = getSupabaseConfig();
  if (!config) return null;
  if (!browserClient) {
    browserClient = createBrowserClient(config.url, config.anonKey);
  }
  return browserClient;
}
