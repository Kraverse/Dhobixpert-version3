import "server-only";
import { BOOKINGS_COLLECTION } from "./bookings-schema";
import { getAdminDb } from "./firebase-admin";
import { decideStatusChange, matchesOrderText, parseOrderQuery, toAdminOrder, type AdminOrder } from "./admin-orders-core";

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

export type StatusUpdateResult =
  | { kind: "ok"; status: string }
  | { kind: "not-found" }
  | { kind: "conflict"; current: string }
  | { kind: "invalid" }
  | { kind: "payment-required"; due: number }
  | { kind: "not-connected" }
  | { kind: "failed" };

/**
 * Moves one booking one stage forward. Runs in a transaction, so the stored stage is checked
 * and changed together. Callers must check the admin session and origin first.
 * Only workflow fields and a payment-override audit entry are written; customer details are never changed.
 */
export async function advanceOrderStatus(reference: string, from: string, to: string, paymentOverride?: { reason: string; approvedBy: string }): Promise<StatusUpdateResult> {
  let db: Awaited<ReturnType<typeof getAdminDb>>;
  try {
    db = await getAdminDb();
  } catch {
    return { kind: "not-connected" };
  }
  if (!db) return { kind: "not-connected" };

  try {
    const ref = db.collection(BOOKINGS_COLLECTION).doc(reference);
    return await db.runTransaction(async (tx): Promise<StatusUpdateResult> => {
      const snap = await tx.get(ref);
      if (!snap.exists) return { kind: "not-found" };
      const decision = decideStatusChange(snap.data()?.status, from, to);
      if (decision.kind === "invalid") return { kind: "invalid" };
      if (decision.kind === "conflict") return { kind: "conflict", current: decision.current };
      if (to === "delivered") {
        const payments = await tx.get(ref.collection("payments"));
        const paid = payments.docs.reduce((sum, payment) => {
          const amount = payment.data().amount;
          return sum + (typeof amount === "number" && Number.isFinite(amount) ? amount : 0);
        }, 0);
        const total = snap.data()?.total;
        const due = Math.max(0, (typeof total === "number" ? total : 0) - paid);
        if (due > 0 && !paymentOverride) return { kind: "payment-required", due };
        if (due > 0 && paymentOverride) {
          tx.create(ref.collection("paymentOverrides").doc(), {
            reason: paymentOverride.reason,
            approvedBy: paymentOverride.approvedBy,
            amountDueAtApproval: due,
            createdAt: new Date(),
          });
        }
      }
      tx.update(ref, { status: to, statusUpdatedAt: new Date() });
      return { kind: "ok", status: to };
    });
  } catch (err) {
    console.error("Admin status update failed", err);
    return { kind: "failed" };
  }
}

export type OrdersSinceResult =
  | { kind: "ok"; orders: AdminOrder[]; truncated: boolean }
  | { kind: "not-connected" }
  | { kind: "failed" };

/**
 * Bookings created at or after `since`, newest first, read with a range query so the window
 * is complete (not just the latest N). Reads at most `limit` rows and says so when more exist.
 * Bookings with no creation time cannot be placed in a window and are not included.
 */
export async function listOrdersSince(since: Date, limit: number): Promise<OrdersSinceResult> {
  try {
    const db = await getAdminDb();
    if (!db) return { kind: "not-connected" };
    const snap = await db
      .collection(BOOKINGS_COLLECTION)
      .where("createdAt", ">=", since)
      .orderBy("createdAt", "desc")
      .limit(limit + 1)
      .get();
    const truncated = snap.docs.length > limit;
    const orders = snap.docs.slice(0, limit).map((doc) => {
      const data = doc.data();
      const created = data.createdAt?.toDate?.() as Date | undefined;
      return toAdminOrder(doc.id, data, created ?? null);
    });
    return { kind: "ok", orders, truncated };
  } catch (err) {
    console.error("Admin analytics read failed", err);
    return { kind: "failed" };
  }
}

/** Newest bookings scanned for name and partial-phone searches. Older bookings are reached by reference or full phone. */
export const SEARCH_SCAN_LIMIT = 500;

export type OrderSearchResult =
  | { kind: "ok"; orders: AdminOrder[]; truncated: boolean }
  | { kind: "not-connected" }
  | { kind: "failed" };

/**
 * Searches bookings for the admin orders page. Callers must check the admin session first.
 * Reference and full-phone queries are exact database lookups, so they reach any booking.
 * Name and partial-phone queries scan only the newest SEARCH_SCAN_LIMIT bookings; `truncated`
 * is true when that scan was full, so older matches may be missing.
 */
export async function searchOrders(raw: string, limit = 100): Promise<OrderSearchResult> {
  const query = parseOrderQuery(raw);
  if (query.kind === "empty") {
    const recent = await listRecentOrders(limit);
    return recent.kind === "ok" ? { kind: "ok", orders: recent.orders, truncated: false } : recent;
  }
  try {
    const db = await getAdminDb();
    if (!db) return { kind: "not-connected" };
    const collection = db.collection(BOOKINGS_COLLECTION);
    const toOrder = (doc: FirebaseFirestore.QueryDocumentSnapshot | FirebaseFirestore.DocumentSnapshot) => {
      const data = doc.data() ?? {};
      const created = data.createdAt?.toDate?.() as Date | undefined;
      return toAdminOrder(doc.id, data, created ?? null);
    };
    const byNewest = (a: AdminOrder, b: AdminOrder) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "");

    if (query.kind === "reference") {
      const snap = await collection.doc(query.reference).get();
      return { kind: "ok", orders: snap.exists ? [toOrder(snap)] : [], truncated: false };
    }
    if (query.kind === "phone") {
      // Equality on one field only, so no composite index is needed. Sorted here instead.
      const snap = await collection.where("customer.phone", "==", query.phone).limit(limit + 1).get();
      const orders = snap.docs.map(toOrder).sort(byNewest);
      return { kind: "ok", orders: orders.slice(0, limit), truncated: snap.docs.length > limit };
    }
    const snap = await collection.orderBy("createdAt", "desc").limit(SEARCH_SCAN_LIMIT).get();
    const orders = snap.docs.map(toOrder).filter((o) => matchesOrderText(o, query)).slice(0, limit);
    return { kind: "ok", orders, truncated: snap.docs.length >= SEARCH_SCAN_LIMIT };
  } catch (err) {
    console.error("Admin order search failed", err);
    return { kind: "failed" };
  }
}
