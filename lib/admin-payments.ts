import "server-only";
import { getAdminDb } from "./firebase-admin";
import { BOOKINGS_COLLECTION } from "./bookings-schema";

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

/** Converts rupees to integer paise, rejecting precision beyond two decimal places. */
export const toPaise = (value: number): number | null => {
  if (!Number.isFinite(value) || value < 0 || value > 100000
    || Math.abs(value * 100 - Math.round(value * 100)) > 0.000001) return null;
  return Math.round(value * 100);
};
export const fromPaise = (value: number) => Math.round(value) / 100;

function paymentState(totalPaise: number, paidPaise: number): PaymentOrder["status"] {
  if (paidPaise <= 0) return "unpaid";
  return paidPaise >= totalPaise ? "paid" : "partial";
}

/** Payment history is append-only under each booking. All arithmetic is performed in paise. */
export async function listPaymentOrders(limit = 100): Promise<PaymentListResult> {
  try {
    const db = await getAdminDb();
    if (!db) return { kind: "not-connected" };
    const snap = await db.collection(BOOKINGS_COLLECTION).orderBy("createdAt", "desc").limit(limit).get();
    const orders = await Promise.all(snap.docs.map(async (doc) => {
      const data = doc.data();
      const customer = (data.customer ?? {}) as Record<string, unknown>;
      const totalPaise = toPaise(asAmount(data.total)) ?? 0;
      const paymentSnap = await doc.ref.collection("payments").orderBy("createdAt", "asc").get();
      const payments: PaymentEntry[] = paymentSnap.docs.map((paymentDoc) => {
        const payment = paymentDoc.data();
        const createdAt = payment.createdAt?.toDate?.() as Date | undefined;
        return {
          id: paymentDoc.id,
          amount: fromPaise(toPaise(asAmount(payment.amount)) ?? 0),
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
      const paidPaise = payments.reduce((sum, payment) => sum + (toPaise(payment.amount) ?? 0), 0);
      return {
        reference: doc.id,
        customerName: typeof customer.name === "string" ? customer.name : "",
        phone: typeof customer.phone === "string" ? customer.phone : "",
        total: fromPaise(totalPaise),
        paid: fromPaise(paidPaise),
        due: fromPaise(Math.max(0, totalPaise - paidPaise)),
        status: paymentState(totalPaise, paidPaise),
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

  const amountPaise = toPaise(input.amount);
  if (amountPaise === null || amountPaise < 1
    || !["cod", "upi", "online"].includes(input.method) || input.note.length > 240) return { kind: "invalid" };

  try {
    const bookingRef = db.collection(BOOKINGS_COLLECTION).doc(input.reference);
    return await db.runTransaction(async (tx) => {
      const booking = await tx.get(bookingRef);
      if (!booking.exists) return { kind: "not-found" } as const;
      const totalPaise = toPaise(asAmount(booking.data()?.total));
      if (totalPaise === null || totalPaise < 1) return { kind: "invalid" } as const;
      const paymentsRef = bookingRef.collection("payments");
      const existing = await tx.get(paymentsRef);
      const paidPaise = existing.docs.reduce((sum, doc) => sum + (toPaise(asAmount(doc.data().amount)) ?? 0), 0);
      if (paidPaise + amountPaise > totalPaise) return { kind: "overpayment" } as const;
      const nextPaidPaise = paidPaise + amountPaise;
      const duePaise = Math.max(0, totalPaise - nextPaidPaise);
      const status = paymentState(totalPaise, nextPaidPaise);
      const paymentRef = paymentsRef.doc();
      tx.create(paymentRef, {
        amount: fromPaise(amountPaise),
        method: input.method,
        note: input.note,
        recordedBy: input.recordedBy,
        createdAt: new Date(),
      });
      tx.update(bookingRef, {
        amountPaid: fromPaise(nextPaidPaise),
        amountDue: fromPaise(duePaise),
        paymentStatus: status,
        paymentUpdatedAt: new Date(),
      });
      return { kind: "ok", paid: fromPaise(nextPaidPaise), due: fromPaise(duePaise), status } as const;
    });
  } catch (error) {
    console.error("Admin payment record failed", error);
    return { kind: "failed" };
  }
}
