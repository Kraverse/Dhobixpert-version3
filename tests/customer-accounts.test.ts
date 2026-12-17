import { describe, expect, it, vi } from "vitest";
import {
  firstName,
  isProfileComplete,
  portalMode,
  profileDetailsOf,
  resolveAccount,
  validateProfileEdit,
  type LegacyCandidate,
} from "@/lib/customers";

const old = (id: string): LegacyCandidate => ({ id });

describe("portal mode", () => {
  it("maps the cookie value, defaulting to login", () => {
    expect(portalMode("signup")).toBe("signup");
    expect(portalMode("admin")).toBe("admin");
    expect(portalMode("customer")).toBe("login");
    expect(portalMode(undefined)).toBe("login");
    expect(portalMode("something-else")).toBe("login");
  });
});

describe("resolveAccount: linking old profiles", () => {
  it("uses the profile already under this uid, without touching anything else", () => {
    expect(resolveAccount("login", true, [old("firebase-1")])).toEqual({ action: "existing" });
    expect(resolveAccount("signup", true, [])).toEqual({ action: "existing" });
  });

  it("links when exactly one old profile has the same verified email", () => {
    expect(resolveAccount("login", false, [old("firebase-1")])).toEqual({ action: "link", from: "firebase-1" });
    expect(resolveAccount("signup", false, [old("firebase-1")])).toEqual({ action: "link", from: "firebase-1" });
  });

  it("never chooses between two or more old profiles: the result is ambiguous", () => {
    expect(resolveAccount("login", false, [old("a"), old("b")])).toEqual({ action: "ambiguous", matches: 2 });
    expect(resolveAccount("signup", false, [old("a"), old("b"), old("c")])).toEqual({ action: "ambiguous", matches: 3 });
  });

  it("an existing profile under this uid wins even when old profiles also match", () => {
    expect(resolveAccount("login", true, [old("a"), old("b")])).toEqual({ action: "existing" });
  });
});

describe("resolveAccount: login and signup", () => {
  it("signup creates a new account when nothing matches", () => {
    expect(resolveAccount("signup", false, [])).toEqual({ action: "create" });
  });

  it("login never creates an account", () => {
    expect(resolveAccount("login", false, [])).toEqual({ action: "no-account" });
  });
});

describe("profile fields", () => {
  it("reads only the four editable fields from a stored profile", () => {
    const p = profileDetailsOf({ name: "Asha", phone: "9876543210", address: "Flat 4, Ambernath East", pin: "421501", email: "x@y.z", secret: "no" });
    expect(p).toEqual({ name: "Asha", phone: "9876543210", address: "Flat 4, Ambernath East", pin: "421501" });
  });

  it("treats missing fields as empty strings", () => {
    expect(profileDetailsOf({})).toEqual({ name: "", phone: "", address: "", pin: "" });
  });

  it("is complete only when the booking form would accept it", () => {
    const good = { name: "Asha", phone: "9876543210", address: "Flat 4, Ambernath East", pin: "421501" };
    expect(isProfileComplete(good)).toBe(true);
    expect(isProfileComplete({ ...good, phone: "" })).toBe(false);
    expect(isProfileComplete({ ...good, pin: "400001" })).toBe(false);
  });

  it("returns the first name for greetings", () => {
    expect(firstName("Asha Kate Rao")).toBe("Asha");
    expect(firstName("  Asha ")).toBe("Asha");
    expect(firstName(null)).toBe("");
  });
});

describe("profile edits", () => {
  const valid = { name: "  Asha Rao ", phone: "+91 98765 43210", address: "  Flat 4, Ambernath East  ", pin: "421501" };

  it("accepts a valid edit and cleans it", () => {
    const r = validateProfileEdit(valid);
    expect(r).toEqual({
      ok: true,
      value: { name: "Asha Rao", phone: "9876543210", address: "Flat 4, Ambernath East", pin: "421501" },
    });
  });

  it("rejects a non-Indian mobile number", () => {
    const r = validateProfileEdit({ ...valid, phone: "1234567890" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.phone).toBeTruthy();
  });

  it("rejects a PIN outside the service area", () => {
    const r = validateProfileEdit({ ...valid, pin: "400001" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.pin).toMatch(/Ambernath/);
  });

  it("rejects a short name and a short address", () => {
    const r = validateProfileEdit({ ...valid, name: "A", address: "x" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["address", "name"]);
  });

  it("ignores fields it does not own, such as email or uid", () => {
    const r = validateProfileEdit({ ...valid, email: "attacker@example.com", uid: "someone-else" });
    expect(r.ok).toBe(true);
    if (r.ok) expect(Object.keys(r.value).sort()).toEqual(["address", "name", "phone", "pin"]);
  });
});

describe("POST /api/account/profile guard", () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");

  it("refuses a request from another site", async () => {
    const { POST } = await import("@/app/api/account/profile/route");
    const r = await POST(new Request("https://dhobixpert.example/api/account/profile", {
      method: "POST",
      headers: { origin: "https://evil.example", "content-type": "application/json" },
      body: "{}",
    }));
    expect(r.status).toBe(403);
  });

  it("refuses a same-site request with no login", async () => {
    const { POST } = await import("@/app/api/account/profile/route");
    const r = await POST(new Request("https://dhobixpert.example/api/account/profile", {
      method: "POST",
      headers: { origin: "https://dhobixpert.example", "content-type": "application/json" },
      body: JSON.stringify({ name: "Asha" }),
    }));
    expect(r.status).toBe(401);
  });

  it("refuses a profile prefill request with no login", async () => {
    const { GET } = await import("@/app/api/account/profile/route");
    const r = await GET(new Request("https://dhobixpert.example/api/account/profile"));
    expect(r.status).toBe(401);
    expect(r.headers.get("cache-control")).toBe("no-store");
  });
});
