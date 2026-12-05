import { createClient } from "@supabase/supabase-js";
import { getSupabaseServiceConfig } from "./config";

/**
 * Client dengan service role - HANYA dipakai di server (route handler/action).
 * Jangan pernah mengimpor modul ini dari komponen client.
 */
export function getSupabaseAdminClient() {
  const config = getSupabaseServiceConfig();
  if (!config) return null;
  return createClient(config.url, config.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
