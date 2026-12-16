/**
 * Customer account storage rules, written against a small Firestore-shaped interface so the
 * same code runs in production (Admin SDK, via customers-server.ts) and in tests (in-memory fake).
 *
 * Guarantees:
 * - A failed read or write returns "unavailable". Nothing is created or overwritten in that case.
 * - Existing profiles are only touched for lastLoginAt. Edited fields are never overwritten.
 * - Legacy profiles are read, never written. They are linked only when exactly one matches.
 */
import { profileDetailsOf, resolveAccount, type AccountMode, type ProfileDetails } from "./customers";

export const CUSTOMERS_COLLECTION = "customers";
/** Set by the callback only when the account could not be prepared, so the retry knows the mode. */
export const ACCOUNT_MODE_COOKIE = "dx_sb_account";
const ALREADY_EXISTS = 6;
const NOT_FOUND = 5;

export type VerifiedUser = { uid: string; email: string; name: string | null; picture: string | null };

/**
 * "not-connected": Firebase is not configured on this deployment (missing env). Nothing was tried.
 * "unavailable": Firebase is configured but a read or write failed. These are different problems:
 * the first needs a deploy setting, the second may clear by itself.
 */
export type AccountResult =
  | { kind: "existing" | "linked" | "created"; profile: ProfileDetails; name: string | null }
  | { kind: "no-account" }
  | { kind: "ambiguous"; matches: number }
  | { kind: "not-connected" }
  | { kind: "unavailable" };

export type LoadResult =
  | { kind: "ok"; name: string | null; email: string; profile: ProfileDetails }
  | { kind: "missing" }
  | { kind: "not-connected" }
  | { kind: "unavailable" };

export type SaveResult = { kind: "ok" } | { kind: "missing" } | { kind: "not-connected" } | { kind: "unavailable" };

/** The database the server gave us, or why there is none. */
export type DbState = { kind: "ready"; db: AccountDb } | { kind: "not-connected" } | { kind: "unavailable" };

/**
 * Decides the database state. Missing env or no Admin database means "not-connected" (a deploy
 * setting). A thrown error while starting the database means "unavailable".
 */
export function databaseState(input: { missing: string[]; db: AccountDb | null; failed: boolean }): DbState {
  if (input.missing.length > 0) return { kind: "not-connected" };
  if (input.failed) return { kind: "unavailable" };
  if (!input.db) return { kind: "not-connected" };
  return { kind: "ready", db: input.db };
}

/** The Firestore surface used here. The Admin SDK satisfies it; tests use a fake. */
export type AccountDb = {
  collection(name: string): {
    doc(id: string): {
      get(): Promise<{ exists: boolean; data(): Record<string, unknown> | undefined }>;
      create(data: Record<string, unknown>): Promise<unknown>;
      update(data: Record<string, unknown>): Promise<unknown>;
    };
    get(): Promise<{ docs: { id: string; data(): Record<string, unknown> }[] }>;
  };
};

const cleanEmail = (email: string) => email.trim().toLowerCase();
const errorCode = (err: unknown) => (err as { code?: unknown } | null)?.code;

function millis(value: unknown): number {
  if (value instanceof Date) return value.getTime();
  const maybe = value as { toDate?: () => Date } | null | undefined;
  const date = maybe?.toDate?.();
  return date instanceof Date ? date.getTime() : 0;
}

/**
 * Runs after a verified Google sign-in. Finds, links or creates the profile for this uid.
 * Returns "ambiguous" without writing anything when more than one legacy profile matches.
 */
export async function ensureAccountIn(
  db: AccountDb,
  user: VerifiedUser,
  mode: AccountMode,
  now: Date = new Date(),
): Promise<AccountResult> {
  try {
    const col = db.collection(CUSTOMERS_COLLECTION);
    const ref = col.doc(user.uid);

    const own = await ref.get();
    if (own.exists) {
      await ref.update({ lastLoginAt: now });
      const data = own.data() ?? {};
      return {
        kind: "existing",
        profile: profileDetailsOf(data),
        name: typeof data.name === "string" ? data.name : user.name,
      };
    }

    // Firestore's == is case- and whitespace-sensitive, and legacy profiles may store the email
    // as typed at the time. So compare normalized emails here, on both sides, instead.
    const email = cleanEmail(user.email);
    const all = await col.get();
    const legacy = all.docs
      .filter((d) => d.id !== user.uid)
      .filter((d) => {
        const stored = d.data().email;
        return typeof stored === "string" && cleanEmail(stored) === email;
      })
      .map((d) => ({ id: d.id, profile: profileDetailsOf(d.data()) }));

    const decision = resolveAccount(mode, false, legacy.map((l) => ({ id: l.id })));
    if (decision.action === "no-account") return { kind: "no-account" };
    if (decision.action === "ambiguous") return { kind: "ambiguous", matches: decision.matches };

    const from = decision.action === "link" ? legacy.find((l) => l.id === decision.from) : undefined;
    const profile: ProfileDetails = from
      ? {
          name: from.profile.name || user.name || "",
          phone: from.profile.phone,
          address: from.profile.address,
          pin: from.profile.pin,
        }
      : { name: user.name || "", phone: "", address: "", pin: "" };

    try {
      await ref.create({
        uid: user.uid,
        email,
        name: profile.name || null,
        picture: user.picture,
        phone: profile.phone,
        address: profile.address,
        pin: profile.pin,
        ...(from ? { linkedFromProfileId: from.id, linkedAt: now } : {}),
        createdAt: now,
        lastLoginAt: now,
      });
    } catch (err) {
      // Another request created this profile first. Use it as it is; never overwrite.
      if (errorCode(err) !== ALREADY_EXISTS) throw err;
      const raced = await ref.get();
      const data = raced.data() ?? {};
      return {
        kind: "existing",
        profile: profileDetailsOf(data),
        name: typeof data.name === "string" ? data.name : user.name,
      };
    }
    return { kind: from ? "linked" : "created", profile, name: profile.name || null };
  } catch (err) {
    console.error("Customer account could not be prepared", errorCode(err) ?? "error");
    return { kind: "unavailable" };
  }
}

/** Reads the signed-in customer's own profile. Missing and unavailable are reported separately. */
export async function loadProfileIn(db: AccountDb, uid: string): Promise<LoadResult> {
  try {
    const snap = await db.collection(CUSTOMERS_COLLECTION).doc(uid).get();
    if (!snap.exists) return { kind: "missing" };
    const data = snap.data() ?? {};
    return {
      kind: "ok",
      name: typeof data.name === "string" ? data.name : null,
      email: typeof data.email === "string" ? data.email : "",
      profile: profileDetailsOf(data),
    };
  } catch (err) {
    console.error("Customer profile could not be read", errorCode(err) ?? "error");
    return { kind: "unavailable" };
  }
}

/** Saves only the editable fields. Uses update, so it can never create a document. */
export async function saveProfileIn(db: AccountDb, uid: string, values: ProfileDetails, now: Date = new Date()): Promise<SaveResult> {
  try {
    await db.collection(CUSTOMERS_COLLECTION).doc(uid).update({
      name: values.name,
      phone: values.phone,
      address: values.address,
      pin: values.pin,
      profileUpdatedAt: now,
    });
    return { kind: "ok" };
  } catch (err) {
    if (errorCode(err) === NOT_FOUND) return { kind: "missing" };
    console.error("Customer profile could not be saved", errorCode(err) ?? "error");
    return { kind: "unavailable" };
  }
}

/** Each wrapper checks the database state first, so a missing setting never looks like an outage. */
export async function ensureAccountFrom(state: DbState, user: VerifiedUser, mode: AccountMode, now: Date = new Date()): Promise<AccountResult> {
  if (state.kind === "not-connected") return { kind: "not-connected" };
  if (state.kind === "unavailable") return { kind: "unavailable" };
  return ensureAccountIn(state.db, user, mode, now);
}

export async function loadProfileFrom(state: DbState, uid: string): Promise<LoadResult> {
  if (state.kind === "not-connected") return { kind: "not-connected" };
  if (state.kind === "unavailable") return { kind: "unavailable" };
  return loadProfileIn(state.db, uid);
}

export async function saveProfileFrom(state: DbState, uid: string, values: ProfileDetails, now: Date = new Date()): Promise<SaveResult> {
  if (state.kind === "not-connected") return { kind: "not-connected" };
  if (state.kind === "unavailable") return { kind: "unavailable" };
  return saveProfileIn(state.db, uid, values, now);
}

export type SignInOutcome =
  | { action: "session"; welcomeNew: boolean; retryLater: boolean }
  | { action: "refuse"; reason: "no-account" | "account-review" };

/**
 * What the callback does with the account result. The Supabase session is kept whenever the
 * person is verified, except when the account must not be used (no account, or ambiguous).
 */
export function signInOutcome(result: AccountResult): SignInOutcome {
  switch (result.kind) {
    case "created":
      return { action: "session", welcomeNew: true, retryLater: false };
    case "linked":
    case "existing":
      return { action: "session", welcomeNew: false, retryLater: false };
    case "unavailable":
    case "not-connected":
      // The person is verified, so keep the session. The account page explains what is wrong.
      return { action: "session", welcomeNew: false, retryLater: true };
    case "no-account":
      return { action: "refuse", reason: "no-account" };
    case "ambiguous":
      return { action: "refuse", reason: "account-review" };
  }
}
