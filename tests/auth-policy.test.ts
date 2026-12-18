import { describe, expect, it } from "vitest";
import {
  ADMIN_SESSION_MS,
  CUSTOMER_SESSION_MS,
  decideLogin,
  isAllowlistedAdmin,
  isAllowlistedOwner,
  isSameOrigin,
  parsePortal,
  readCookie,
  sessionCookieOptions,
} from "@/lib/auth-policy";

describe("admin allowlist", () => {
  it("accepts the approved verified admin email", () => {
    expect(isAllowlistedAdmin("katkekartik07@gmail.com", true)).toBe(true);
    expect(isAllowlistedAdmin("dhobixpert@gmail.com", true)).toBe(true);
  });
  it("ignores case and surrounding spaces in the email", () => {
    expect(isAllowlistedAdmin("  KatkeKartik07@Gmail.com ", true)).toBe(true);
  });
  it("rejects any other Google account", () => {
    expect(isAllowlistedAdmin("someone.else@gmail.com", true)).toBe(false);
    expect(isAllowlistedAdmin("katkekartik07@gmail.com.evil.test", true)).toBe(false);
  });
  it("rejects the approved email when it is not verified", () => {
    expect(isAllowlistedAdmin("katkekartik07@gmail.com", false)).toBe(false);
    expect(isAllowlistedAdmin("katkekartik07@gmail.com", undefined)).toBe(false);
  });
  it("rejects a missing email", () => {
    expect(isAllowlistedAdmin(null, true)).toBe(false);
    expect(isAllowlistedAdmin("", true)).toBe(false);
  });
});


describe("owner allowlist", () => {
  it("allows the verified owner account", () => {
    expect(isAllowlistedOwner("katkekartik07@gmail.com", true)).toBe(true);
    expect(isAllowlistedOwner("dhobixpert@gmail.com", true)).toBe(true);
  });
  it("normalizes owner email casing and whitespace", () => {
    expect(isAllowlistedOwner("  KatkeKartik07@Gmail.com ", true)).toBe(true);
  });
  it("does not grant owner rights to a different admin", () => {
    expect(isAllowlistedOwner("another.admin@example.com", true)).toBe(false);
  });
  it("rejects an unverified or missing owner email", () => {
    expect(isAllowlistedOwner("katkekartik07@gmail.com", false)).toBe(false);
    expect(isAllowlistedOwner(null, true)).toBe(false);
  });
});

describe("login decisions", () => {
  it("lets a verified non-admin in on the customer portal", () => {
    expect(decideLogin("customer", { email: "asha@example.com", emailVerified: true })).toEqual({ ok: true, isAdmin: false });
  });
  it("refuses a non-admin on the admin portal", () => {
    expect(decideLogin("admin", { email: "asha@example.com", emailVerified: true })).toEqual({ ok: false, reason: "not-admin" });
  });
  it("lets the approved admin into the admin portal", () => {
    expect(decideLogin("admin", { email: "katkekartik07@gmail.com", emailVerified: true })).toEqual({ ok: true, isAdmin: true });
    expect(decideLogin("admin", { email: "dhobixpert@gmail.com", emailVerified: true })).toEqual({ ok: true, isAdmin: true });
  });
  it("refuses unverified emails on both portals", () => {
    expect(decideLogin("customer", { email: "asha@example.com", emailVerified: false })).toEqual({ ok: false, reason: "unverified-email" });
    expect(decideLogin("admin", { email: "katkekartik07@gmail.com", emailVerified: false })).toEqual({ ok: false, reason: "unverified-email" });
  });
  it("defaults unknown portal values to customer", () => {
    expect(parsePortal("admin")).toBe("admin");
    expect(parsePortal("anything")).toBe("customer");
    expect(parsePortal(undefined)).toBe("customer");
  });
});

describe("session cookie settings", () => {
  it("is HttpOnly, SameSite=Lax, site-wide, and Secure in production", () => {
    const prod = sessionCookieOptions(CUSTOMER_SESSION_MS, true);
    expect(prod).toMatchObject({ httpOnly: true, secure: true, sameSite: "lax", path: "/" });
    expect(sessionCookieOptions(CUSTOMER_SESSION_MS, false).secure).toBe(false);
  });
  it("gives admins a shorter session than customers, within Firebase's 14-day limit", () => {
    expect(ADMIN_SESSION_MS).toBeLessThan(CUSTOMER_SESSION_MS);
    expect(CUSTOMER_SESSION_MS).toBeLessThanOrEqual(14 * 24 * 60 * 60 * 1000);
    expect(sessionCookieOptions(ADMIN_SESSION_MS, true).maxAge).toBe(12 * 60 * 60);
  });
  it("clears the cookie with maxAge 0 on logout", () => {
    expect(sessionCookieOptions(0, true).maxAge).toBe(0);
  });
});

describe("same-origin check", () => {
  const req = (origin?: string) =>
    new Request("https://dhobixpert.example/api/auth/session", { method: "POST", headers: origin ? { origin } : {} });
  it("accepts the same origin", () => {
    expect(isSameOrigin(req("https://dhobixpert.example"))).toBe(true);
  });
  it("refuses another site", () => {
    expect(isSameOrigin(req("https://evil.example"))).toBe(false);
  });
  it("refuses a missing or malformed Origin", () => {
    expect(isSameOrigin(req())).toBe(false);
    expect(isSameOrigin(req("not a url"))).toBe(false);
  });
});

describe("cookie header parsing", () => {
  it("finds the named cookie among others", () => {
    expect(readCookie("a=1; dx_session=abc%20def; b=2", "dx_session")).toBe("abc def");
  });
  it("returns undefined when absent or malformed", () => {
    expect(readCookie(null, "dx_session")).toBeUndefined();
    expect(readCookie("other=1", "dx_session")).toBeUndefined();
    expect(readCookie("dx_session=%E0%A4%A", "dx_session")).toBeUndefined();
  });
});
