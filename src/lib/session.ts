import { cookies } from "next/headers";
import { cache } from "react";
import { VIEWER_COOKIE } from "./constants";
import { getSupabaseServerClient } from "./supabase/server";
import type { ViewerInfo } from "./types";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Identitas perangkat (cookie) agar favorit tetap tersimpan tanpa login. */
export async function getDeviceId(): Promise<string> {
  const store = await cookies();
  const value = store.get(VIEWER_COOKIE)?.value;
  if (value && UUID_PATTERN.test(value)) return value;
  // Buat UUID unik untuk setiap perangkat tamu baru.
  const newId = crypto.randomUUID();
  try {
    store.set(VIEWER_COOKIE, newId, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 365, // 1 tahun
    });
  } catch {
    // Server Component tidak boleh menulis cookie. Proxy sudah menangani
    // cookie yang hilang/tidak valid; fallback ini menjaga render tetap hidup.
  }
  return newId;
}

/**
 * Identitas efektif: user Supabase bila sedang login, selain itu id perangkat.
 * Di-cache per request (React cache) agar tidak ada network call Supabase
 * berulang untuk request yang sama — terutama penting untuk tamu/guest.
 */
export const getViewer = cache(async (): Promise<ViewerInfo> => {
  const deviceId = await getDeviceId();
  // Tamu tanpa cookie sesi Supabase tidak perlu network call getUser()
  // di setiap halaman/API.
  const cookieStore = await cookies();
  const hasAuthCookie = cookieStore
    .getAll()
    .some(
      (cookie) =>
        cookie.name.startsWith("sb-") &&
        cookie.name.includes("auth-token") &&
        !cookie.name.endsWith("code-verifier"),
    );
  const supabase = hasAuthCookie ? await getSupabaseServerClient() : null;

  if (supabase) {
    try {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (user) {
        const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;
        const fullName =
          typeof metadata.full_name === "string"
            ? metadata.full_name
            : typeof metadata.name === "string"
              ? metadata.name
              : null;
        return {
          id: user.id,
          email: user.email ?? null,
          name: fullName,
          isAuthenticated: true,
          provider: "supabase",
        };
      }
    } catch {
      // Token tidak valid / Supabase tidak tersedia - fallback ke mode tamu.
    }
  }

  // Tamu: kembalikan identitas perangkat tanpa network call tambahan.
  return {
    id: deviceId,
    email: null,
    name: null,
    isAuthenticated: false,
    provider: "device",
  };
});

export async function getViewerUserId(): Promise<string> {
  const viewer = await getViewer();
  return viewer.id;
}
