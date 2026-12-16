import "server-only";
import { getAdminDb } from "./firebase-admin";
import { firebaseEnvProblems } from "./firebase-config";
import {
  databaseState,
  ensureAccountFrom,
  loadProfileFrom,
  saveProfileFrom,
  type AccountDb,
  type AccountResult,
  type DbState,
  type LoadResult,
  type SaveResult,
  type VerifiedUser,
} from "./customer-accounts-core";
import type { AccountMode, ProfileDetails } from "./customers";

export { CUSTOMERS_COLLECTION, ACCOUNT_MODE_COOKIE, signInOutcome } from "./customer-accounts-core";
export type { AccountResult, LoadResult, SaveResult, VerifiedUser } from "./customer-accounts-core";

let reportedMissing = false;

/**
 * The database state for this request. Logs once, naming the missing variables (never their
 * values), so an operator can see the cause in the runtime logs.
 */
async function database(): Promise<DbState> {
  const missing = firebaseEnvProblems(process.env);
  if (missing.length > 0) {
    if (!reportedMissing) {
      reportedMissing = true;
      console.error(`Customer accounts are not connected. Missing environment variables: ${missing.join(", ")}`);
    }
    return databaseState({ missing, db: null, failed: false });
  }
  try {
    // The Admin SDK Firestore class satisfies AccountDb; the cast only narrows its generic types.
    const db = (await getAdminDb()) as unknown as AccountDb | null;
    return databaseState({ missing, db, failed: false });
  } catch {
    console.error("Firebase Admin database could not start");
    return databaseState({ missing, db: null, failed: true });
  }
}

export async function ensureAccount(user: VerifiedUser, mode: AccountMode, now: Date = new Date()): Promise<AccountResult> {
  return ensureAccountFrom(await database(), user, mode, now);
}

export async function loadProfile(uid: string): Promise<LoadResult> {
  return loadProfileFrom(await database(), uid);
}

export async function saveProfile(uid: string, values: ProfileDetails, now: Date = new Date()): Promise<SaveResult> {
  return saveProfileFrom(await database(), uid, values, now);
}
