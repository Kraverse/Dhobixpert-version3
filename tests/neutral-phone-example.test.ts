import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { normaliseMobile, validateDetails, type Details } from "@/lib/details";

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");

// The example shown in the phone field is a neutral number, not a real customer's.
describe("phone field example", () => {
  it("shows the neutral example in the booking and profile forms", () => {
    expect(read("../components/booking/DetailsStep.tsx")).toContain('placeholder="9876543210"');
    expect(read("../components/account/ProfileForm.tsx")).toContain('placeholder="9876543210"');
  });

  it("does not leave the old personal number anywhere in the source", () => {
    for (const rel of ["../components/booking/DetailsStep.tsx", "../components/account/ProfileForm.tsx", "../lib/details.ts"]) {
      expect(read(rel)).not.toContain("9172735664");
    }
  });

  it("is a valid Indian mobile number, so the example matches what the form accepts", () => {
    const base: Details = { name: "Asha Rao", phone: "9876543210", address: "12 Main Road, Ambernath", pin: "421501", note: "" };
    expect(validateDetails(base)).toEqual({});
  });

  it("keeps the 91-prefix rule unchanged", () => {
    expect(normaliseMobile("9123456789")).toBe("9123456789");
    expect(normaliseMobile("+91 98765 43210")).toBe("9876543210");
  });
});
