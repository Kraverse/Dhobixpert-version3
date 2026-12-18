import { describe, expect, it } from "vitest";
import { calculateAmountDue, matchesOrderText, parseOrderQuery, toAdminOrder, MAX_ORDER_QUERY_LENGTH } from "@/lib/admin-orders-core";

const base = (customer: Record<string, unknown>) =>
  toAdminOrder("DX-261215-K7M2", { status: "booked", customer, lines: [], total: 0 }, null);

describe("parseOrderQuery", () => {
  it("treats blank input as empty", () => {
    expect(parseOrderQuery("   ")).toEqual({ kind: "empty" });
  });

  it("recognises a full booking reference in any case and upper-cases it", () => {
    expect(parseOrderQuery(" dx-261215-k7m2 ")).toEqual({ kind: "reference", reference: "DX-261215-K7M2" });
  });

  it("recognises new secure 10-character references for exact lookup", () => {
    expect(parseOrderQuery("dx-261218-abcdefghjk")).toEqual({ kind: "reference", reference: "DX-261218-ABCDEFGHJK" });
  });

  it("does not treat a partial reference as an exact reference", () => {
    expect(parseOrderQuery("DX-2612").kind).toBe("text");
  });

  it("uses the last 10 digits of a phone number with formatting or country code", () => {
    expect(parseOrderQuery("9876543210")).toEqual({ kind: "phone", phone: "9876543210" });
    expect(parseOrderQuery("+91 98765 43210")).toEqual({ kind: "phone", phone: "9876543210" });
    expect(parseOrderQuery("(098) 765-43210")).toEqual({ kind: "phone", phone: "9876543210" });
  });

  it("keeps a short digit run as a partial-phone text search", () => {
    expect(parseOrderQuery("98765")).toEqual({ kind: "text", text: "98765", digits: "98765" });
  });

  it("lower-cases name searches", () => {
    expect(parseOrderQuery("  Asha Rao ")).toEqual({ kind: "text", text: "asha rao", digits: "" });
  });

  it("cuts overlong input instead of failing", () => {
    const q = parseOrderQuery("a".repeat(500));
    expect(q.kind === "text" && q.text.length).toBe(MAX_ORDER_QUERY_LENGTH);
  });
});

describe("calculateAmountDue", () => {
  it("uses paise for fractional totals and payments", () => {
    expect(calculateAmountDue(127.5, [127])).toBe(0.5);
    expect(calculateAmountDue(127.5, [127.5])).toBe(0);
    expect(calculateAmountDue(127.5, [100, 27.49])).toBe(0.01);
  });
});

describe("matchesOrderText", () => {
  const order = base({ name: "Asha Rao", phone: "9876543210" });

  it("matches a name regardless of case or part of the name", () => {
    expect(matchesOrderText(order, { text: "asha", digits: "" })).toBe(true);
    expect(matchesOrderText(order, { text: "rao", digits: "" })).toBe(true);
  });

  it("matches a partial phone number inside the stored phone", () => {
    expect(matchesOrderText(order, { text: "43210", digits: "43210" })).toBe(true);
  });

  it("does not match unrelated text or digits", () => {
    expect(matchesOrderText(order, { text: "priya", digits: "" })).toBe(false);
    expect(matchesOrderText(order, { text: "99999", digits: "99999" })).toBe(false);
  });

  it("does not match a missing name or phone", () => {
    const empty = base({});
    expect(matchesOrderText(empty, { text: "asha", digits: "" })).toBe(false);
    expect(matchesOrderText(empty, { text: "98", digits: "98" })).toBe(false);
  });
});
