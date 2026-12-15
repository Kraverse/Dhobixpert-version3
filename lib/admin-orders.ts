import "server-only";
import { BOOKINGS_COLLECTION } from "./bookings-db";
import { getAdminDb } from "./firebase-admin";
import { toAdminOrder, type AdminOrder } from "./admin-orders-core";

/**
 * Reads bookings for the admin dashboard with the Firebase Admin SDK (server only).
 * Callers must check the admin session first. Results include customer contact details,
 * so never send them to a non-admin response.
 */
export type OrdersResult =
  | { kind: "ok"; orders: AdminOrder[] }
  | { kind: "not-connected" }
  | { kind: "failed" };

export async function listRecentOrders(limit = 100): Promise<OrdersResult> {
  try {
    const db = await getAdminDb();
    if (!db) return { kind: "not-connected" };
    const snap = await db.collection(BOOKINGS_COLLECTION).orderBy("createdAt", "desc").limit(limit).get();
    const orders = snap.docs.map((doc) => {
      const data = doc.data();
      const created = data.createdAt?.toDate?.() as Date | undefined;
      return toAdminOrder(doc.id, data, created ?? null);
    });
    return { kind: "ok", orders };
  } catch (err) {
    console.error("Admin order list failed", err);
    return { kind: "failed" };
  }
}
