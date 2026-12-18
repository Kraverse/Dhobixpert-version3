import { describe, expect, it } from "vitest";
import { fromPaise, toPaise } from "@/lib/admin-payments";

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
