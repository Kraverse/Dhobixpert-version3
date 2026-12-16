import "server-only";
import { getAdminDb } from "./firebase-admin";
import { profileDetailsOf, resolveAccount, type AccountMode, type LegacyCandidate, type ProfileDetails } from "./customers";

/**
 * Customer profiles in Firestore, one document per Supabase uid. Server (Admin SDK) only.
 * Old profiles that match the verified email are linked, never changed or deleted.
 */
export const CUSTOMERS_COLLECTION = "customers";
const ALREADY_EXISTS = 6;
const NOT_FOUND = 5;

export type VerifiedUser = { uid: string; email: string; name: string | null; picture: string | null };

export type AccountResult =
  | { kind: "existing" | "linked" | "created"; profile: ProfileDetails; name: string | null }
  | { kind: "no-account" }
  | { kind: "unavailable" };

const cleanEmail = (email: string) => email.trim().toLowerCase();
const errorCode = (err: unknown) => (err as { code?: unknown })?.code;

/**
 * Runs after a verified Google sign-in. Creates, links or finds the profile for this uid.
 * - Existing profile: only lastLoginAt is refreshed. Edited fields are never overwritten.
 * - Otherwise, an old profile with the same verified email is linked by copying its details.
 * - Otherwise signup creates a blank profile, and login returns "no-account".
 */
export async function ensureAccount(user: VerifiedUser, mode: AccountMode, now: Date = new Date()): Promise<AccountResult> {
  try {
    const db = await getAdminDb();
    if (!db) return { kind: "unavailable" };
    const col = db.collection(CUSTOMERS_COLLECTION);
    const ref = col.doc(user.uid);
    const email = cleanEmail(user.email);

    const own = await ref.get();
    if (own.exists) {
      await ref.update({ lastLoginAt: now });
      const data = own.data() ?? {};
      return { kind: "existing", profile: profileDetailsOf(data), name: typeof data.name === "string" ? data.name : user.name };
    }

    const found = await col.where("email", "==", email).limit(10).get();
    const old = found.docs
      .filter((d) => d.id !== user.uid)
      .map((d) => {
        const profile = profileDetailsOf(d.data());
        const lastLogin = d.data().lastLoginAt?.toDate?.() as Date | undefined;
        const candidate: LegacyCandidate = {
          id: d.id,
          hasDetails: Boolean(profile.phone && profile.address),
          lastLoginMs: lastLogin?.getTime() ?? 0,
        };
        return { candidate, profile };
      });

    const decision = resolveAccount(mode, false, old.map((o) => o.candidate));
    if (decision.action === "no-account") return { kind: "no-account" };

    const from = decision.action === "link" ? old.find((o) => o.candidate.id === decision.from) : undefined;
    const profile: ProfileDetails = from
      ? { name: from.profile.name || user.name || "", phone: from.profile.phone, address: from.profile.address, pin: from.profile.pin }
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
        ...(from ? { linkedFromProfileId: from.candidate.id, linkedAt: now } : {}),
        createdAt: now,
        lastLoginAt: now,
      });
    } catch (err) {
      // Another request created it first. Use that profile; do not overwrite it.
      if (errorCode(err) !== ALREADY_EXISTS) throw err;
      const raced = await ref.get();
      return { kind: "existing", profile: profileDetailsOf(raced.data() ?? {}), name: user.name };
    }
    return {
      kind: from ? "linked" : "created",
      profile,
      name: profile.name || null,
    };
  } catch (err) {
    console.error("Customer account could not be prepared", err);
    return { kind: "unavailable" };
  }
}

export type LoadedProfile = { name: string | null; email: string; profile: ProfileDetails };

/** Reads the signed-in customer's own profile. Null when there is none yet or Firebase is unavailable. */
export async function loadProfile(uid: string): Promise<LoadedProfile | null> {
  try {
    const db = await getAdminDb();
    if (!db) return null;
    const snap = await db.collection(CUSTOMERS_COLLECTION).doc(uid).get();
    if (!snap.exists) return null;
    const data = snap.data() ?? {};
    return {
      name: typeof data.name === "string" ? data.name : null,
      email: typeof data.email === "string" ? data.email : "",
      profile: profileDetailsOf(data),
    };
  } catch (err) {
    console.error("Customer profile could not be read", err);
    return null;
  }
}

export type SaveProfileResult = { kind: "ok" } | { kind: "missing" } | { kind: "unavailable" } | { kind: "failed" };

/** Saves only the editable profile fields, for the signed-in customer's own document. */
export async function saveProfile(uid: string, values: ProfileDetails, now: Date = new Date()): Promise<SaveProfileResult> {
  try {
    const db = await getAdminDb();
    if (!db) return { kind: "unavailable" };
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
    console.error("Customer profile could not be saved", err);
    return { kind: "failed" };
  }
}
