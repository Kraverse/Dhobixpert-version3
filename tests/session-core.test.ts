import { describe, expect, it, vi } from "vitest";
import { ADMIN_SESSION_MS, CUSTOMER_SESSION_MS } from "@/lib/auth-policy";
import { startSession, userFromSessionCookie, type AuthLike, type DecodedLike } from "@/lib/session-core";
import { upsertCustomerProfile, type ProfileStore } from "@/lib/customers";

const customer: DecodedLike = { uid: "u1", email: "asha@example.com", email_verified: true, name: "Asha", picture: "p.png" };
const admin: DecodedLike = { uid: "a1", email: "katkekartik07@gmail.com", email_verified: true, name: "Kartik" };

/** A fake of the Firebase Admin Auth methods we use. */
function fakeAuth(decoded: DecodedLike | Error, opts: { sessionError?: boolean } = {}) {
  const auth = {
    verifyIdToken: vi.fn(async () => {
      if (decoded instanceof Error) throw decoded;
      return decoded;
    }),
    createSessionCookie: vi.fn(async (_token: string, _o: { expiresIn: number }) => {
      if (opts.sessionError) throw new Error("token not recent");
      return "COOKIE";
    }),
    verifySessionCookie: vi.fn(async (_c: string, _check?: boolean) => {
      if (decoded instanceof Error) throw decoded;
      return decoded;
    }),
  };
  return auth satisfies AuthLike & Record<string, unknown>;
}

describe("startSession", () => {
  it("creates a customer session with the customer lifetime", async () => {
    const auth = fakeAuth(customer);
    const r = await startSession(auth, "idtoken", "customer");
    expect(r).toMatchObject({ ok: true, cookie: "COOKIE", maxAgeMs: CUSTOMER_SESSION_MS, user: { uid: "u1", isAdmin: false } });
    expect(auth.createSessionCookie).toHaveBeenCalledWith("idtoken", { expiresIn: CUSTOMER_SESSION_MS });
  });

  it("checks revocation when verifying the ID token", async () => {
    const auth = fakeAuth(customer);
    await startSession(auth, "idtoken", "customer");
    expect(auth.verifyIdToken).toHaveBeenCalledWith("idtoken", true);
  });

  it("creates a 12-hour session for the approved admin on the admin portal", async () => {
    const r = await startSession(fakeAuth(admin), "idtoken", "admin");
    expect(r).toMatchObject({ ok: true, maxAgeMs: ADMIN_SESSION_MS, user: { isAdmin: true } });
  });

  it("refuses a non-admin on the admin portal and never creates a cookie", async () => {
    const auth = fakeAuth(customer);
    const r = await startSession(auth, "idtoken", "admin");
    expect(r).toEqual({ ok: false, status: 403, reason: "not-admin" });
    expect(auth.createSessionCookie).not.toHaveBeenCalled();
  });

  it("refuses an unverified email and never creates a cookie", async () => {
    const auth = fakeAuth({ ...customer, email_verified: false });
    const r = await startSession(auth, "idtoken", "customer");
    expect(r).toEqual({ ok: false, status: 403, reason: "unverified-email" });
    expect(auth.createSessionCookie).not.toHaveBeenCalled();
  });

  it("rejects a forged or expired ID token with 401", async () => {
    const r = await startSession(fakeAuth(new Error("invalid token")), "bad", "customer");
    expect(r).toEqual({ ok: false, status: 401, reason: "invalid-token" });
  });

  it("rejects a token that is not recently signed in", async () => {
    const r = await startSession(fakeAuth(customer, { sessionError: true }), "old", "customer");
    expect(r).toEqual({ ok: false, status: 401, reason: "invalid-token" });
  });
});

describe("userFromSessionCookie", () => {
  it("returns the user for a valid cookie, checking revocation", async () => {
    const auth = fakeAuth(customer);
    const user = await userFromSessionCookie(auth, "COOKIE");
    expect(user).toMatchObject({ uid: "u1", email: "asha@example.com" });
    expect(auth.verifySessionCookie).toHaveBeenCalledWith("COOKIE", true);
  });

  it("returns null for an expired or revoked cookie", async () => {
    expect(await userFromSessionCookie(fakeAuth(new Error("session-cookie-expired")), "OLD")).toBeNull();
    expect(await userFromSessionCookie(fakeAuth(new Error("session-cookie-revoked")), "REVOKED")).toBeNull();
  });

  it("returns null when the verified email is unverified", async () => {
    expect(await userFromSessionCookie(fakeAuth({ ...customer, email_verified: false }), "C")).toBeNull();
  });

  it("re-derives admin status from the allowlist, not from any stored flag", async () => {
    const user = await userFromSessionCookie(fakeAuth({ ...customer, uid: "x", email: "other@gmail.com" }), "C");
    expect(user?.isAdmin).toBe(false);
  });
});

describe("customer profile", () => {
  function memoryStore() {
    const docs = new Map<string, Record<string, unknown>>();
    const store: ProfileStore = {
      async upsert(uid, apply) {
        const exists = docs.has(uid);
        docs.set(uid, { ...(docs.get(uid) ?? {}), ...apply(exists) });
        return { created: !exists };
      },
    };
    return { store, docs };
  }
  const user = { uid: "u1", email: "asha@example.com", name: "Asha", picture: null };

  it("creates the profile on first login (registration) with createdAt", async () => {
    const { store, docs } = memoryStore();
    const t1 = new Date("2026-01-01T00:00:00Z");
    const r = await upsertCustomerProfile(store, user, t1);
    expect(r.created).toBe(true);
    expect(docs.get("u1")).toMatchObject({ uid: "u1", email: "asha@example.com", createdAt: t1, lastLoginAt: t1 });
  });

  it("keeps createdAt on later logins and refreshes lastLoginAt", async () => {
    const { store, docs } = memoryStore();
    const t1 = new Date("2026-01-01T00:00:00Z");
    const t2 = new Date("2026-02-01T00:00:00Z");
    await upsertCustomerProfile(store, user, t1);
    const r = await upsertCustomerProfile(store, user, t2);
    expect(r.created).toBe(false);
    expect(docs.get("u1")).toMatchObject({ createdAt: t1, lastLoginAt: t2 });
  });
});
