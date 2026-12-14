import { NextResponse, type NextRequest } from "next/server";
import { createAuthRouteClient, safeNextPath } from "@/lib/supabase/route-client";

export const dynamic = "force-dynamic";

/**
 * Memulai login Google dari server: code verifier PKCE disimpan sebagai
 * cookie pada response redirect ini, lalu ditukar di /auth/callback.
 * Cara ini tidak bergantung pada penyimpanan browser client.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const next = safeNextPath(request.nextUrl.searchParams.get("next"));
  const loginUrl = new URL("/login", request.url);
  const response = NextResponse.redirect(loginUrl);
  const supabase = createAuthRouteClient(request, response);
  if (!supabase) return response;

  const callbackUrl = new URL("/auth/callback", request.url);
  callbackUrl.searchParams.set("next", next);

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: callbackUrl.toString(),
      skipBrowserRedirect: true,
    },
  });

  if (error || !data.url) {
    loginUrl.searchParams.set("auth_error", "google");
    response.headers.set("location", loginUrl.toString());
    return response;
  }

  response.headers.set("location", data.url);
  return response;
}
