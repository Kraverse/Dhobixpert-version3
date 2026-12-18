import { describe, expect, it } from "vitest";
import { isValidReference, normaliseReference } from "@/lib/reference";
import { makeSecureReference } from "@/lib/booking-reference-server";

describe("booking references", () => {
  it("continues accepting legacy four-character references", () => {
    expect(isValidReference("DX-261215-K7M2")).toBe(true);
  });
  it("creates secure longer references accepted by public tracking validation", () => {
    const reference = makeSecureReference(new Date("2026-12-18T12:00:00.000Z"));
    expect(reference).toMatch(/^DX-261218-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{10}$/);
    expect(isValidReference(reference)).toBe(true);
  });
  it("normalizes references without changing the stored format", () => {
    expect(normaliseReference(" dx-261215-k7m2 ")).toBe("DX-261215-K7M2");
  });
});
