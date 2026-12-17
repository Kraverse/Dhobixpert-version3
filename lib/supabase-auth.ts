import "server-only";
import { ADMIN_EMAILS, SESSION_COOKIE_NAME, isAllowlistedAdmin, isAllowlistedOwner, readCookie } from "./auth-policy";
import { verifySupabaseAccessToken } from "./supabase-jwt";

export const ACCESS_COOKIE = "dx_sb_access";
export const REFRESH_COOKIE = "dx_sb_refresh";
export const PKCE_COOKIE = "dx_sb_pkce";
/** Which portal the login started on ("customer" or "admin"). Set at login, read at callback. */
export const PORTAL_COOKIE = "dx_sb_portal";

export type SessionUser = {
  uid: string;
  email: string;
  name: string | null;
  picture: string | null;
  isAdmin: boolean;
  isOwner: boolean;
};

function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  // Same key under either name. Vercel holds it as NEXT_PUBLIC_SUPABASE_ANON_KEY.
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase Auth is not configured");
  return { url: url.replace(/\/$/, ""), key };
}

export function authCookieOptions(maxAge: number, secure = process.env.NODE_ENV === "production") {
  return { httpOnly: true, secure, sameSite: "lax" as const, path: "/", maxAge };
}

async function requestUser(accessToken: string): Promise<SessionUser | null> {
  const { url, key } = config();

  // Verify current ES256 tokens locally to avoid a network round-trip to Auth.
  // Fall back to Auth for legacy HS256 tokens and temporary JWKS failures.
  let algorithm = "";
  try {
    const header = accessToken.split(".")[0];
    algorithm = JSON.parse(Buffer.from(header, "base64url").toString("utf8")).alg ?? "";
  } catch {
    // Let Supabase Auth reject malformed or legacy opaque test/session tokens.
    algorithm = "";
  }

  if (algorithm === "ES256") {
    const verified = await verifySupabaseAccessToken(accessToken, url);
    if (verified) {
      return {
        uid: verified.uid,
        email: verified.email,
        name: verified.name,
        picture: verified.picture,
        isAdmin: isAllowlistedAdmin(verified.email, true),
        isOwner: isAllowlistedOwner(verified.email, true),
      };
    }
  } else if (algorithm && algorithm !== "HS256") {
    return null;
  }
  const response = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: key, Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!response.ok) return null;
  const user = await response.json();
  const email = typeof user.email === "string" ? user.email : "";
  const verified = Boolean(user.email_confirmed_at || user.confirmed_at);
  if (!email || !verified) return null;
  const providers: string[] = user.app_metadata?.providers ?? [];
  if (!providers.includes("google")) return null;
  const meta = user.user_metadata ?? {};
  return {
    uid: user.id,
    email,
    name: typeof meta.full_name === "string" ? meta.full_name : typeof meta.name === "string" ? meta.name : null,
    picture: typeof meta.avatar_url === "string" ? meta.avatar_url : null,
    isAdmin: isAllowlistedAdmin(email, true),
    isOwner: isAllowlistedOwner(email, true),
  };
}

export async function userFromCookieHeader(header: string | null): Promise<SessionUser | null> {
  const access = readCookie(header, ACCESS_COOKIE);
  if (!access) return null;
  try { return await requestUser(access); } catch { return null; }
}

export async function refreshAccessToken(refreshToken: string) {
  const { url, key } = config();
  const response = await fetch(`${url}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
    cache: "no-store",
  });
  if (!response.ok) return null;
  return response.json() as Promise<{ access_token: string; refresh_token: string; expires_in: number }>;
}

export function accessTokenExpiresSoon(token: string): boolean {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(payload));
    return typeof claims.exp !== "number" || claims.exp * 1000 < Date.now() + 60_000;
  } catch { return true; }
}

export function supabaseAuthConfig() { return config(); }
export { SESSION_COOKIE_NAME, ADMIN_EMAILS };
