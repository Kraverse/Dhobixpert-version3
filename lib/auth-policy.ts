/**
 * Pure login and session rules. No Firebase or Next.js imports, so these are unit-tested.
 * Admin status is always derived on the server from the verified Google email.
 * Nothing in the browser can grant admin access.
 */

/** Only this verified Google account may use the admin area. */
export const ADMIN_EMAILS: readonly string[] = ["katkekartik07@gmail.com"];

export const SESSION_COOKIE_NAME = "dx_session";

/** Customer sessions last 5 days. Firebase allows at most 14 days for session cookies. */
export const CUSTOMER_SESSION_MS = 5 * 24 * 60 * 60 * 1000;
/** Admin sessions last 12 hours, so a forgotten admin login ends the same day. */
export const ADMIN_SESSION_MS = 12 * 60 * 60 * 1000;

export type Portal = "customer" | "admin";

export function parsePortal(value: unknown): Portal {
  return value === "admin" ? "admin" : "customer";
}

export function isAllowlistedAdmin(email: string | null | undefined, emailVerified: boolean | undefined): boolean {
  if (emailVerified !== true || !email) return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

export type LoginDecision =
  | { ok: true; isAdmin: boolean }
  | { ok: false; reason: "unverified-email" | "not-admin" };

/** Decides whether a verified Google identity may start a session on this portal. */
export function decideLogin(
  portal: Portal,
  claims: { email?: string | null; emailVerified?: boolean },
): LoginDecision {
  if (!claims.email || claims.emailVerified !== true) return { ok: false, reason: "unverified-email" };
  const isAdmin = isAllowlistedAdmin(claims.email, true);
  if (portal === "admin" && !isAdmin) return { ok: false, reason: "not-admin" };
  return { ok: true, isAdmin };
}

export function sessionMaxAgeMs(isAdmin: boolean): number {
  return isAdmin ? ADMIN_SESSION_MS : CUSTOMER_SESSION_MS;
}

/** HttpOnly so scripts cannot read it, SameSite=Lax to block cross-site posts, Secure in production. */
export function sessionCookieOptions(maxAgeMs: number, secure: boolean) {
  return {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    path: "/",
    maxAge: Math.max(0, Math.floor(maxAgeMs / 1000)),
  };
}

/** State-changing session calls must come from this same site. A missing Origin is refused. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0 || part.slice(0, i).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(i + 1).trim());
    } catch {
      return undefined;
    }
  }
  return undefined;
}
