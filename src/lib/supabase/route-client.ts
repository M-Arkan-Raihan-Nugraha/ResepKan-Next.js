import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "./config";

/**
 * Client Supabase untuk Route Handler auth.
 * Cookie (termasuk code verifier PKCE dan sesi) ditulis langsung ke
 * response agar pasti terkirim bersama redirect.
 */
export function createAuthRouteClient(request: NextRequest, response: NextResponse) {
  const config = getSupabaseConfig();
  if (!config) return null;
  return createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        }
      },
    },
  });
}

export function safeNextPath(value: string | null, fallback = "/profile"): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : fallback;
}
