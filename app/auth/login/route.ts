import { NextRequest, NextResponse } from "next/server";
import { PKCE_COOKIE, PORTAL_COOKIE, authCookieOptions, supabaseAuthConfig } from "@/lib/supabase-auth";
import { randomBytes, createHash } from "node:crypto";

export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  // "admin" | "signup" | "customer" (login). Anything else is a normal customer login.
  const requested = request.nextUrl.searchParams.get("portal");
  const portal = requested === "admin" ? "admin" : requested === "signup" ? "signup" : "customer";
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  let config: { url: string; key: string };
  try {
    config = supabaseAuthConfig();
  } catch {
    // Misconfigured environment: send the visitor back with a readable message, not a server error.
    const back = new URL(portal === "admin" ? "/admin/login?error=oauth" : "/login?error=oauth", request.nextUrl.origin);
    return NextResponse.redirect(back);
  }
  const { url, key } = config;
  // The callback URL is this deployment's own origin, with NO query string. Supabase only
  // accepts redirect_to values that match its Redirect URLs list, and an extra ?portal=
  // would miss the list and fall back to the Site URL (production). The portal travels in a cookie.
  const callback = new URL("/auth/callback", request.nextUrl.origin);
  const authorize = new URL(`${url}/auth/v1/authorize`);
  authorize.searchParams.set("provider", "google");
  authorize.searchParams.set("redirect_to", callback.toString());
  authorize.searchParams.set("code_challenge", challenge);
  authorize.searchParams.set("code_challenge_method", "s256");
  authorize.searchParams.set("scopes", "openid email profile");
  authorize.searchParams.set("apikey", key);
  const response = NextResponse.redirect(authorize);
  response.cookies.set(PKCE_COOKIE, verifier, authCookieOptions(600));
  response.cookies.set(PORTAL_COOKIE, portal, authCookieOptions(600));
  return response;
}
