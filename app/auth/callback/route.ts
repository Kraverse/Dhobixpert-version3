import { NextRequest, NextResponse } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE, PKCE_COOKIE, PORTAL_COOKIE, authCookieOptions, supabaseAuthConfig } from "@/lib/supabase-auth";
import { isAllowlistedAdmin } from "@/lib/auth-policy";
import { upsertCustomerProfile } from "@/lib/customers";
import { customerStore } from "@/lib/customers-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  // The portal comes from the cookie set when login started, not from the callback URL.
  const portal = request.cookies.get(PORTAL_COOKIE)?.value === "admin" ? "admin" : "customer";
  const code = request.nextUrl.searchParams.get("code");
  const verifier = request.cookies.get(PKCE_COOKIE)?.value;
  const fail = (reason: string) => {
    const response = NextResponse.redirect(new URL(portal === "admin" ? `/admin/login?error=${reason}` : "/login?error=oauth", request.url));
    response.cookies.set(PKCE_COOKIE, "", authCookieOptions(0));
    response.cookies.set(PORTAL_COOKIE, "", authCookieOptions(0));
    return response;
  };
  if (!code || !verifier) return fail("oauth");

  try {
    const { url, key } = supabaseAuthConfig();
    const tokenResponse = await fetch(`${url}/auth/v1/token?grant_type=pkce`, {
      method: "POST",
      headers: { apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
      cache: "no-store",
    });
    if (!tokenResponse.ok) return fail("oauth");
    const tokens = await tokenResponse.json();
    const userResponse = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey: key, Authorization: `Bearer ${tokens.access_token}` },
      cache: "no-store",
    });
    if (!userResponse.ok) return fail("oauth");
    const user = await userResponse.json();
    const email = typeof user.email === "string" ? user.email : "";
    const verified = Boolean(user.email_confirmed_at || user.confirmed_at);
    const providers: string[] = user.app_metadata?.providers ?? [];
    if (!email || !verified || !providers.includes("google")) return fail("oauth");
    if (portal === "admin" && !isAllowlistedAdmin(email, true)) return fail("forbidden");

    // Customer profile in Firestore. Best effort: a Firebase problem must not block login.
    try {
      await upsertCustomerProfile(customerStore, {
        uid: String(user.id),
        email,
        name: typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : null,
        picture: typeof user.user_metadata?.avatar_url === "string" ? user.user_metadata.avatar_url : null,
      });
    } catch {
      console.error("Customer profile could not be saved. Check the Firebase service account.");
    }

    const destination = new URL(portal === "admin" ? "/admin" : "/login", request.url);
    const response = NextResponse.redirect(destination);
    response.cookies.set(ACCESS_COOKIE, tokens.access_token, authCookieOptions(Math.min(Number(tokens.expires_in) || 3600, 3600)));
    response.cookies.set(REFRESH_COOKIE, tokens.refresh_token, authCookieOptions(60 * 60 * 24 * 30));
    response.cookies.set(PKCE_COOKIE, "", authCookieOptions(0));
    response.cookies.set(PORTAL_COOKIE, "", authCookieOptions(0));
    return response;
  } catch {
    return fail("oauth");
  }
}
