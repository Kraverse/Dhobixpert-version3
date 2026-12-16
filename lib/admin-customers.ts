import "server-only";
import { FieldPath } from "firebase-admin/firestore";
import { CUSTOMERS_COLLECTION } from "./customer-accounts-core";
import { getAdminDb } from "./firebase-admin";
import {
  clampPageSize,
  takePage,
  toAdminCustomer,
  type AdminCustomer,
} from "./admin-customers-core";

/**
 * Reads saved customer profiles for the admin dashboard (server only, Admin SDK).
 * Callers must check the admin session first: these include phone and address.
 *
 * Paging is by document id, so every profile is reachable, including legacy profiles that
 * have no createdAt. Within one page the list is sorted newest first; across pages it is not.
 */
export type CustomersPage =
  | { kind: "ok"; customers: AdminCustomer[]; nextCursor: string | null; total: number }
  | { kind: "not-connected" }
  | { kind: "failed" };

export async function listCustomers(opts: { after?: string; pageSize?: number } = {}): Promise<CustomersPage> {
  try {
    const db = await getAdminDb();
    if (!db) return { kind: "not-connected" };
    const pageSize = clampPageSize(opts.pageSize);
    const col = db.collection(CUSTOMERS_COLLECTION);
    const base = col.orderBy(FieldPath.documentId());
    const query = opts.after ? base.startAfter(opts.after) : base;

    const [snap, count] = await Promise.all([
      query.limit(pageSize + 1).get(),
      col.count().get(),
    ]);
    const rows = snap.docs.map((doc) => toAdminCustomer(doc.id, doc.data()));
    const { items, nextCursor } = takePage(rows, pageSize);
    items.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
    return { kind: "ok", customers: items, nextCursor, total: count.data().count };
  } catch (err) {
    console.error("Admin customer list failed", err);
    return { kind: "failed" };
  }
}
