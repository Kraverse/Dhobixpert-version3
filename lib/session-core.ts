/**
 * Session creation and verification, written against a small interface so tests can
 * pass a fake. The real implementation is the Firebase Admin Auth object (lib/firebase-admin.ts).
 */
import { decideLogin, isAllowlistedAdmin, sessionMaxAgeMs, type Portal } from "./auth-policy";

export type DecodedLike = {
  uid: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
};

export type AuthLike = {
  verifyIdToken(idToken: string, checkRevoked?: boolean): Promise<DecodedLike>;
  createSessionCookie(idToken: string, options: { expiresIn: number }): Promise<string>;
  verifySessionCookie(cookie: string, checkRevoked?: boolean): Promise<DecodedLike>;
};

export type SessionUser = {
  uid: string;
  email: string;
  name: string | null;
  picture: string | null;
  isAdmin: boolean;
};

/** Only verified Google emails become users. isAdmin is recomputed from the allowlist. */
export function toSessionUser(d: DecodedLike): SessionUser | null {
  if (!d.email || d.email_verified !== true) return null;
  return {
    uid: d.uid,
    email: d.email,
    name: d.name ?? null,
    picture: d.picture ?? null,
    isAdmin: isAllowlistedAdmin(d.email, true),
  };
}

/** The part of a user that the browser may see. Never includes the picture or token data. */
export function publicUser(u: SessionUser) {
  return { uid: u.uid, email: u.email, name: u.name, isAdmin: u.isAdmin };
}

export type StartResult =
  | { ok: true; cookie: string; maxAgeMs: number; user: SessionUser }
  | { ok: false; status: 401 | 403; reason: "invalid-token" | "unverified-email" | "not-admin" };

/**
 * Turns a fresh Firebase ID token into a server-side session cookie.
 * Refuses non-admin accounts on the admin portal before any cookie is created.
 */
export async function startSession(auth: AuthLike, idToken: string, portal: Portal): Promise<StartResult> {
  let decoded: DecodedLike;
  try {
    decoded = await auth.verifyIdToken(idToken, true);
  } catch {
    return { ok: false, status: 401, reason: "invalid-token" };
  }
  const decision = decideLogin(portal, { email: decoded.email, emailVerified: decoded.email_verified });
  if (!decision.ok) return { ok: false, status: 403, reason: decision.reason };
  const user = toSessionUser(decoded);
  if (!user) return { ok: false, status: 403, reason: "unverified-email" };

  const maxAgeMs = sessionMaxAgeMs(user.isAdmin);
  let cookie: string;
  try {
    cookie = await auth.createSessionCookie(idToken, { expiresIn: maxAgeMs });
  } catch {
    return { ok: false, status: 401, reason: "invalid-token" };
  }
  return { ok: true, cookie, maxAgeMs, user };
}

/** Returns the user for a session cookie, or null if it is missing, forged, expired or revoked. */
export async function userFromSessionCookie(auth: AuthLike, cookie: string): Promise<SessionUser | null> {
  try {
    const decoded = await auth.verifySessionCookie(cookie, true);
    return toSessionUser(decoded);
  } catch {
    return null;
  }
}
