import { NextResponse, type NextRequest } from "next/server";
import { VIEWER_COOKIE } from "@/lib/constants";
import { updateSupabaseSession } from "@/lib/supabase/middleware";

const ONE_YEAR = 60 * 60 * 24 * 365;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function proxy(request: NextRequest) {
  const existing = request.cookies.get(VIEWER_COOKIE)?.value;
  const hasValidViewer = Boolean(existing && UUID_PATTERN.test(existing));
  const viewerId = hasValidViewer ? existing! : crypto.randomUUID();

  if (!hasValidViewer) {
    request.cookies.set(VIEWER_COOKIE, viewerId);
  }

  const response = NextResponse.next({ request });

  if (!hasValidViewer) {
    response.cookies.set({
      name: VIEWER_COOKIE,
      value: viewerId,
      path: "/",
      maxAge: ONE_YEAR,
      sameSite: "lax",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    });
  }

  const sessionResponse = await updateSupabaseSession(request, response);

  const isDev = process.env.NODE_ENV !== "production";
  const scriptSrc = isDev
    ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
    : "script-src 'self' 'unsafe-inline'";

  sessionResponse.headers.set(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      scriptSrc,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "img-src 'self' data: https:",
      "font-src 'self' data: https://fonts.gstatic.com",
      "connect-src 'self' https://*.supabase.co https://api.groq.com https://generativelanguage.googleapis.com",
      "frame-ancestors 'none'",
    ].join("; "),
  );
  sessionResponse.headers.set("X-Content-Type-Options", "nosniff");
  sessionResponse.headers.set("X-Frame-Options", "DENY");
  sessionResponse.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  sessionResponse.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

  if (process.env.NODE_ENV === "production") {
    sessionResponse.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains; preload",
    );
  }

  return sessionResponse;
}

export const config = {
  matcher: [
    /*
     * Semua route kecuali aset statis & file PWA agar sesi Supabase
     * selalu segar tanpa mengganggu caching.
     */
    "/((?!_next/static|_next/image|icons|favicon.ico|manifest.webmanifest|sw.js|robots.txt).*)",
  ],
};
