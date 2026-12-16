import { NextRequest, NextResponse } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE, accessTokenExpiresSoon, authCookieOptions, refreshAccessToken } from "@/lib/supabase-auth";

export async function proxy(request: NextRequest) {
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!refresh || (access && !accessTokenExpiresSoon(access))) return NextResponse.next({ request });

  const tokens = await refreshAccessToken(refresh).catch(() => null);
  if (!tokens?.access_token || !tokens.refresh_token) {
    const response = NextResponse.next({ request });
    response.cookies.set(ACCESS_COOKIE, "", authCookieOptions(0));
    response.cookies.set(REFRESH_COOKIE, "", authCookieOptions(0));
    return response;
  }

  // Update request cookies too, so the current server render sees the refreshed access token.
  request.cookies.set(ACCESS_COOKIE, tokens.access_token);
  request.cookies.set(REFRESH_COOKIE, tokens.refresh_token);
  const response = NextResponse.next({ request });
  response.cookies.set(ACCESS_COOKIE, tokens.access_token, authCookieOptions(Math.min(Number(tokens.expires_in) || 3600, 3600)));
  response.cookies.set(REFRESH_COOKIE, tokens.refresh_token, authCookieOptions(60 * 60 * 24 * 30));
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
