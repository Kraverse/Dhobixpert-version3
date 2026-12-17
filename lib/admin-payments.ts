import "server-only";
import { getAdminDb } from "./firebase-admin";
import { BOOKINGS_COLLECTION } from "./bookings-db";

export type PaymentMethod = "cod" | "upi" | "online";
export type PaymentEntry = {
  id: string;
  amount: number;
  method: PaymentMethod;
  note: string;
  recordedBy: string;
  createdAt: string | null;
};
export type PaymentOverride = {
  id: string;
  reason: string;
  approvedBy: string;
  amountDueAtApproval: number;
  createdAt: string | null;
};
export type PaymentOrder = {
  reference: string;
  customerName: string;
  phone: string;
  total: number;
  paid: number;
  due: number;
  status: "unpaid" | "partial" | "paid";
  payments: PaymentEntry[];
  overrides: PaymentOverride[];
};

export type PaymentListResult =
  | { kind: "ok"; orders: PaymentOrder[] }
  | { kind: "not-connected" }
  | { kind: "failed" };

const asAmount = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? value : 0;

function paymentState(total: number, paid: number): PaymentOrder["status"] {
  if (paid <= 0) return "unpaid";
  return paid >= total ? "paid" : "partial";
}

/** Payment history is append-only under each booking. Summary values are recalculated from entries. */
export async function listPaymentOrders(limit = 100): Promise<PaymentListResult> {
  try {
    const db = await getAdminDb();
    if (!db) return { kind: "not-connected" };
    const snap = await db.collection(BOOKINGS_COLLECTION).orderBy("createdAt", "desc").limit(limit).get();
    const orders = await Promise.all(snap.docs.map(async (doc) => {
      const data = doc.data();
      const customer = (data.customer ?? {}) as Record<string, unknown>;
      const total = asAmount(data.total);
      const paymentSnap = await doc.ref.collection("payments").orderBy("createdAt", "asc").get();
      const payments: PaymentEntry[] = paymentSnap.docs.map((paymentDoc) => {
        const payment = paymentDoc.data();
        const createdAt = payment.createdAt?.toDate?.() as Date | undefined;
        return {
          id: paymentDoc.id,
          amount: asAmount(payment.amount),
          method: payment.method === "upi" || payment.method === "online" ? payment.method : "cod",
          note: typeof payment.note === "string" ? payment.note : "",
          recordedBy: typeof payment.recordedBy === "string" ? payment.recordedBy : "Admin",
          createdAt: createdAt ? createdAt.toISOString() : null,
        };
      });
      const overrideSnap = await doc.ref.collection("paymentOverrides").orderBy("createdAt", "asc").get();
      const overrides: PaymentOverride[] = overrideSnap.docs.map((overrideDoc) => {
        const override = overrideDoc.data();
        const createdAt = override.createdAt?.toDate?.() as Date | undefined;
        return {
          id: overrideDoc.id,
          reason: typeof override.reason === "string" ? override.reason : "",
          approvedBy: typeof override.approvedBy === "string" ? override.approvedBy : "Owner",
          amountDueAtApproval: asAmount(override.amountDueAtApproval),
          createdAt: createdAt ? createdAt.toISOString() : null,
        };
      });
      const paid = payments.reduce((sum, payment) => sum + payment.amount, 0);
      return {
        reference: doc.id,
        customerName: typeof customer.name === "string" ? customer.name : "",
        phone: typeof customer.phone === "string" ? customer.phone : "",
        total,
        paid,
        due: Math.max(0, total - paid),
        status: paymentState(total, paid),
        payments,
        overrides,
      } satisfies PaymentOrder;
    }));
    return { kind: "ok", orders };
  } catch (error) {
    console.error("Admin payment list failed", error);
    return { kind: "failed" };
  }
}

export type RecordPaymentResult =
  | { kind: "ok"; paid: number; due: number; status: PaymentOrder["status"] }
  | { kind: "not-found" | "not-connected" | "invalid" | "overpayment" | "failed" };

/** Adds an immutable payment entry and updates the order's cached payment summary atomically. */
export async function recordOrderPayment(input: {
  reference: string;
  amount: number;
  method: PaymentMethod;
  note: string;
  recordedBy: string;
}): Promise<RecordPaymentResult> {
  let db: Awaited<ReturnType<typeof getAdminDb>>;
  try { db = await getAdminDb(); } catch { return { kind: "not-connected" }; }
  if (!db) return { kind: "not-connected" };
  if (!Number.isSafeInteger(input.amount) || input.amount < 1 || input.amount > 100000) return { kind: "invalid" };
  if (!["cod", "upi", "online"].includes(input.method) || input.note.length > 240) return { kind: "invalid" };

  try {
    const bookingRef = db.collection(BOOKINGS_COLLECTION).doc(input.reference);
    return await db.runTransaction(async (tx) => {
      const booking = await tx.get(bookingRef);
      if (!booking.exists) return { kind: "not-found" } as const;
      const total = asAmount(booking.data()?.total);
      if (!Number.isSafeInteger(total) || total < 1) return { kind: "invalid" } as const;
      const paymentsRef = bookingRef.collection("payments");
      const existing = await tx.get(paymentsRef);
      const paid = existing.docs.reduce((sum, doc) => sum + asAmount(doc.data().amount), 0);
      if (paid + input.amount > total) return { kind: "overpayment" } as const;
      const nextPaid = paid + input.amount;
      const due = Math.max(0, total - nextPaid);
      const status = paymentState(total, nextPaid);
      const paymentRef = paymentsRef.doc();
      tx.create(paymentRef, {
        amount: input.amount,
        method: input.method,
        note: input.note,
        recordedBy: input.recordedBy,
        createdAt: new Date(),
      });
      tx.update(bookingRef, {
        amountPaid: nextPaid,
        amountDue: due,
        paymentStatus: status,
        paymentUpdatedAt: new Date(),
      });
      return { kind: "ok", paid: nextPaid, due, status } as const;
    });
  } catch (error) {
    console.error("Admin payment record failed", error);
    return { kind: "failed" };
  }
}
