import { describe, expect, it, vi } from "vitest";

const { getAdminDb } = vi.hoisted(() => ({ getAdminDb: vi.fn() }));
vi.mock("@/lib/firebase-admin", () => ({ getAdminDb }));

import { fromPaise, isValidPaymentRequestId, recordOrderPayment, toPaise } from "@/lib/admin-payments";

describe("payment amount precision", () => {
  it("converts fractional rupee totals to integer paise", () => {
    expect(toPaise(127.5)).toBe(12750);
    expect(toPaise(0.01)).toBe(1);
    expect(fromPaise(12750)).toBe(127.5);
  });
  it("rejects values with more than two decimal places and unsafe amounts", () => {
    expect(toPaise(1.001)).toBeNull();
    expect(toPaise(-1)).toBeNull();
    expect(toPaise(100001)).toBeNull();
    expect(toPaise(Number.NaN)).toBeNull();
  });
});

describe("payment idempotency request keys", () => {
  it("accepts UUID v4 keys", () => {
    expect(isValidPaymentRequestId("d9428888-122b-4a3e-9b7d-5a2e8f8b8a11")).toBe(true);
  });
  it("rejects missing, malformed, and non-v4 keys", () => {
    expect(isValidPaymentRequestId(undefined)).toBe(false);
    expect(isValidPaymentRequestId("payment-123")).toBe(false);
    expect(isValidPaymentRequestId("d9428888-122b-1a3e-9b7d-5a2e8f8b8a11")).toBe(false);
    expect(isValidPaymentRequestId("d9428888-122b-4a3e-7b7d-5a2e8f8b8a11")).toBe(false);
  });
});

const REQUEST_ID = "d9428888-122b-4a3e-9b7d-5a2e8f8b8a11";
const input = { reference: "DX-261218-ABCDEFGHJK", requestId: REQUEST_ID, amount: 25, method: "upi" as const, note: "Receipt 42", recordedBy: "owner@example.com" };

function setupTransaction(priorPayment?: Record<string, unknown>) {
  const bookingRef = { collection: vi.fn() };
  const paymentsRef = { doc: vi.fn() };
  const paymentRef = {};
  bookingRef.collection.mockReturnValue(paymentsRef);
  paymentsRef.doc.mockReturnValue(paymentRef);
  const bookingSnap = { exists: true, data: () => ({ total: 100 }) };
  const paymentSnap = { exists: Boolean(priorPayment), data: () => priorPayment };
  const historySnap = { docs: priorPayment ? [{ data: () => priorPayment }] : [] };
  const tx = {
    get: vi.fn(async (ref: unknown) => {
      if (ref === bookingRef) return bookingSnap;
      if (ref === paymentRef) return paymentSnap;
      if (ref === paymentsRef) return historySnap;
      throw new Error("Unexpected transaction read");
    }),
    create: vi.fn(),
    update: vi.fn(),
  };
  getAdminDb.mockResolvedValue({
    collection: () => ({ doc: () => bookingRef }),
    runTransaction: async (callback: (transaction: typeof tx) => unknown) => callback(tx),
  });
  return tx;
}

describe("recordOrderPayment idempotency", () => {
  it("creates the payment using the request key as its stable document ID", async () => {
    const tx = setupTransaction();
    await expect(recordOrderPayment(input)).resolves.toEqual({ kind: "ok", paid: 25, due: 75, status: "partial" });
    expect(tx.create).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ amount: 25, method: "upi" }));
    expect(tx.update).toHaveBeenCalledOnce();
  });

  it("returns the existing result on a retry without writing a second payment", async () => {
    const tx = setupTransaction({ amount: 25, method: "upi", note: "Receipt 42", recordedBy: "owner@example.com" });
    await expect(recordOrderPayment(input)).resolves.toEqual({ kind: "ok", paid: 25, due: 75, status: "partial" });
    expect(tx.create).not.toHaveBeenCalled();
    expect(tx.update).not.toHaveBeenCalled();
  });

  it("rejects reusing the same request key with different details", async () => {
    const tx = setupTransaction({ amount: 25, method: "upi", note: "Receipt 42", recordedBy: "owner@example.com" });
    await expect(recordOrderPayment({ ...input, amount: 30 })).resolves.toEqual({ kind: "idempotency-conflict" });
    expect(tx.create).not.toHaveBeenCalled();
    expect(tx.update).not.toHaveBeenCalled();
  });
});
