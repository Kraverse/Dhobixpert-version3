/**
 * Customer profile rules. Profiles live in the Firestore collection "customers", one
 * document per Supabase uid. Only the server writes them (through the Admin SDK).
 * Profiles created before the Supabase move are linked by verified email; they are never changed.
 */
import { validateDetails, normaliseMobile, type Details } from "./details";

export type ProfileUser = { uid: string; email: string; name: string | null; picture: string | null };

/** Runs read-then-write for one profile, atomically. Returns whether it was created. */
export type ProfileStore = {
  upsert(uid: string, apply: (exists: boolean) => Record<string, unknown>): Promise<{ created: boolean }>;
};

export function profileFields(exists: boolean, user: ProfileUser, now: Date): Record<string, unknown> {
  const base = { email: user.email, name: user.name, picture: user.picture, lastLoginAt: now };
  return exists ? base : { uid: user.uid, ...base, createdAt: now };
}

/** First login creates the profile (registration). Later logins only refresh the login time. */
export function upsertCustomerProfile(store: ProfileStore, user: ProfileUser, now: Date = new Date()) {
  return store.upsert(user.uid, (exists) => profileFields(exists, user, now));
}

/* ---------- Accounts: login, signup and linking old profiles ---------- */

export type AccountMode = "login" | "signup";

/** Maps the portal cookie value to the flow. Unknown values fall back to login. */
export function portalMode(value: unknown): "login" | "signup" | "admin" {
  if (value === "admin") return "admin";
  if (value === "signup") return "signup";
  return "login";
}

/** An older profile with the same verified email, found in Firestore. */
export type LegacyCandidate = { id: string; hasDetails: boolean; lastLoginMs: number };

export type AccountDecision =
  | { action: "existing" }
  | { action: "link"; from: string }
  | { action: "create" }
  | { action: "no-account" };

/**
 * Decides what happens after a verified Google sign-in.
 * - Profile already under this uid: use it.
 * - Older profile with the same verified email: link to it (the old one is never changed).
 * - Nothing found: signup creates an account; login refuses, so nobody gets an account by accident.
 */
export function resolveAccount(mode: AccountMode, ownExists: boolean, candidates: LegacyCandidate[]): AccountDecision {
  if (ownExists) return { action: "existing" };
  if (candidates.length > 0) {
    // Prefer the old profile that already has phone and address, then the most recent login.
    const best = [...candidates].sort((a, b) =>
      Number(b.hasDetails) - Number(a.hasDetails) || b.lastLoginMs - a.lastLoginMs || a.id.localeCompare(b.id),
    )[0];
    return { action: "link", from: best.id };
  }
  return mode === "signup" ? { action: "create" } : { action: "no-account" };
}

/** Profile fields a customer may see and edit. Email and uid are never editable. */
export type ProfileDetails = { name: string; phone: string; address: string; pin: string };

export function profileDetailsOf(data: Record<string, unknown>): ProfileDetails {
  const s = (v: unknown) => (typeof v === "string" ? v : "");
  return { name: s(data.name), phone: s(data.phone), address: s(data.address), pin: s(data.pin) };
}

/** A profile is complete when the booking form would accept it as it is. */
export function isProfileComplete(p: ProfileDetails): boolean {
  return Object.keys(validateDetails({ ...p, note: "" })).length === 0;
}

/** Checks an edit. Returns the clean values to store, or the first problem per field. */
export function validateProfileEdit(input: Record<string, unknown>):
  | { ok: true; value: ProfileDetails }
  | { ok: false; errors: Partial<Record<keyof ProfileDetails, string>> } {
  const d = {
    name: typeof input.name === "string" ? input.name : "",
    phone: typeof input.phone === "string" ? input.phone : "",
    address: typeof input.address === "string" ? input.address : "",
    pin: typeof input.pin === "string" ? input.pin : "",
  };
  const errors = validateDetails({ ...d, note: "" } as Details);
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      name: d.name.trim(),
      phone: normaliseMobile(d.phone),
      address: d.address.trim(),
      pin: d.pin.trim(),
    },
  };
}

/** Name for greetings: the first word of the saved name, or the Google name. */
export function firstName(name: string | null | undefined): string {
  const first = (name ?? "").trim().split(/\s+/)[0] ?? "";
  return first;
}
