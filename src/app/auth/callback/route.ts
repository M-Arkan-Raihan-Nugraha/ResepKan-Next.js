import { NextResponse, type NextRequest } from "next/server";
import { migrateFavorites } from "@/lib/data/store";
import { getDeviceId } from "@/lib/session";
import { createAuthRouteClient, safeNextPath } from "@/lib/supabase/route-client";

export const dynamic = "force-dynamic";

/**
 * Menukar kode PKCE (Google OAuth, magic link, reset kata sandi)
 * menjadi sesi di server, lalu mengarahkan ke halaman tujuan.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const next = safeNextPath(request.nextUrl.searchParams.get("next"), "/generate");
  const response = NextResponse.redirect(new URL(next, request.url));
  const code = request.nextUrl.searchParams.get("code");
  const supabase = createAuthRouteClient(request, response);

  if (!code || !supabase) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("auth_error", "callback");
    return NextResponse.redirect(loginUrl);
  }

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("auth_error", "callback");
    return NextResponse.redirect(loginUrl);
  }

  const deviceId = await getDeviceId().catch(() => null);
  if (deviceId && deviceId !== data.user.id) {
    await migrateFavorites(deviceId, data.user.id).catch(() => undefined);
  }

  return response;
}
