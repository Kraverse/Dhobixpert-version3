import "server-only";
import { getAdminDb } from "./firebase-admin";
import type { ProfileStore } from "./customers";

/** Firestore implementation. The read and write happen in one transaction. */
export const customerStore: ProfileStore = {
  async upsert(uid, apply) {
    const db = await getAdminDb();
    if (!db) throw new Error("Firebase Admin is not configured");
    const ref = db.collection("customers").doc(uid);
    return db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      tx.set(ref, apply(snap.exists), { merge: true });
      return { created: !snap.exists };
    });
  },
};
