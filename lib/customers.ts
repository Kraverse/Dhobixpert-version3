/**
 * Customer profile rules. Profiles live in the Firestore collection "customers", one
 * document per Firebase uid. Only the server writes them (through the Admin SDK).
 */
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
