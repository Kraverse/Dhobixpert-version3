import { describe, expect, it } from "vitest";
import { fromPaise, isValidPaymentRequestId, toPaise } from "@/lib/admin-payments";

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
