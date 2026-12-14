import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "./config";

/**
 * Menyegarkan cookie sesi Supabase pada setiap request.
 * Dipanggil dari `src/middleware.ts`.
 */
export async function updateSupabaseSession(
  request: NextRequest,
  response: NextResponse,
): Promise<NextResponse> {
  const config = getSupabaseConfig();
  if (!config) return response;
  // Jangan sentuh callback auth: getUser() di sini menghapus cookie
  // code-verifier PKCE sebelum kode OAuth/magic-link ditukar sesi.
  if (request.nextUrl.pathname.startsWith("/auth/")) return response;
  const hasAuthCookie = request.cookies
    .getAll()
    .some(
      (cookie) =>
        cookie.name.startsWith("sb-") &&
        cookie.name.includes("auth-token") &&
        !cookie.name.endsWith("code-verifier"),
    );
  if (!hasAuthCookie) return response;

  try {
    const supabase = createServerClient(config.url, config.anonKey, {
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
    // Wajib dipanggil agar token yang hampir kedaluwarsa ikut diperbarui.
    await supabase.auth.getUser();
  } catch {
    // Abaikan: aplikasi tetap berjalan dengan identitas perangkat.
  }
  return response;
}
