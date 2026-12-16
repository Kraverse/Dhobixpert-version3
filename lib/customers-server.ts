import "server-only";
import { getAdminDb } from "./firebase-admin";
import {
  ensureAccountIn,
  loadProfileIn,
  saveProfileIn,
  type AccountDb,
  type AccountResult,
  type LoadResult,
  type SaveResult,
  type VerifiedUser,
} from "./customer-accounts-core";
import type { AccountMode, ProfileDetails } from "./customers";

export { CUSTOMERS_COLLECTION, ACCOUNT_MODE_COOKIE, signInOutcome } from "./customer-accounts-core";
export type { AccountResult, LoadResult, SaveResult, VerifiedUser } from "./customer-accounts-core";

/** Admin SDK database, or "unavailable" when Firebase is not configured or fails to start. */
async function database(): Promise<AccountDb | null> {
  try {
    const db = await getAdminDb();
    // The Admin SDK Firestore class satisfies AccountDb; the cast only narrows its generic types.
    return db as unknown as AccountDb | null;
  } catch {
    console.error("Firebase Admin database could not start");
    return null;
  }
}

export async function ensureAccount(user: VerifiedUser, mode: AccountMode, now: Date = new Date()): Promise<AccountResult> {
  const db = await database();
  if (!db) return { kind: "unavailable" };
  return ensureAccountIn(db, user, mode, now);
}

export async function loadProfile(uid: string): Promise<LoadResult> {
  const db = await database();
  if (!db) return { kind: "unavailable" };
  return loadProfileIn(db, uid);
}

export async function saveProfile(uid: string, values: ProfileDetails, now: Date = new Date()): Promise<SaveResult> {
  const db = await database();
  if (!db) return { kind: "unavailable" };
  return saveProfileIn(db, uid, values, now);
}
