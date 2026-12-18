/**
 * Pure login and session rules. No Firebase or Next.js imports, so these are unit-tested.
 * Admin and owner status are always derived on the server from a verified Google email.
 * Nothing in the browser can grant either role.
 */

/** Accounts allowed to enter the admin area. */
export const ADMIN_EMAILS: readonly string[] = ["katkekartik07@gmail.com", "dhobixpert@gmail.com"];

/** Owners have the additional permission to approve audited delivery overrides. */
export const OWNER_EMAILS: readonly string[] = ["katkekartik07@gmail.com", "dhobixpert@gmail.com"];

export const SESSION_COOKIE_NAME = "dx_session";

export const CUSTOMER_SESSION_MS = 5 * 24 * 60 * 60 * 1000;
export const ADMIN_SESSION_MS = 12 * 60 * 60 * 1000;

export type Portal = "customer" | "admin";

export function parsePortal(value: unknown): Portal {
  return value === "admin" ? "admin" : "customer";
}

function isAllowlistedEmail(
  email: string | null | undefined,
  emailVerified: boolean | undefined,
  allowlist: readonly string[],
): boolean {
  if (emailVerified !== true || !email) return false;
  return allowlist.includes(email.trim().toLowerCase());
}

export function isAllowlistedAdmin(email: string | null | undefined, emailVerified: boolean | undefined): boolean {
  return isAllowlistedEmail(email, emailVerified, ADMIN_EMAILS);
}

export function isAllowlistedOwner(email: string | null | undefined, emailVerified: boolean | undefined): boolean {
  return isAllowlistedEmail(email, emailVerified, OWNER_EMAILS);
}

export type LoginDecision =
  | { ok: true; isAdmin: boolean }
  | { ok: false; reason: "unverified-email" | "not-admin" };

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

export function sessionCookieOptions(maxAgeMs: number, secure: boolean) {
  return {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    path: "/",
    maxAge: Math.max(0, Math.floor(maxAgeMs / 1000)),
  };
}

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
