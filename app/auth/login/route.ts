import { NextRequest, NextResponse } from "next/server";
import { PKCE_COOKIE, authCookieOptions, supabaseAuthConfig } from "@/lib/supabase-auth";
import { randomBytes, createHash } from "node:crypto";

export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  const portal = request.nextUrl.searchParams.get("portal") === "admin" ? "admin" : "customer";
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const { url, key } = supabaseAuthConfig();
  const callback = new URL("/auth/callback", request.url);
  callback.searchParams.set("portal", portal);
  const authorize = new URL(`${url}/auth/v1/authorize`);
  authorize.searchParams.set("provider", "google");
  authorize.searchParams.set("redirect_to", callback.toString());
  authorize.searchParams.set("code_challenge", challenge);
  authorize.searchParams.set("code_challenge_method", "s256");
  authorize.searchParams.set("scopes", "openid email profile");
  authorize.searchParams.set("apikey", key);
  const response = NextResponse.redirect(authorize);
  response.cookies.set(PKCE_COOKIE, verifier, authCookieOptions(600));
  return response;
}
