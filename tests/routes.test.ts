import { beforeAll, describe, expect, it, vi } from "vitest";

// The Admin SDK is replaced with a fake, so these tests exercise the real guards.
// The fake accepts three cookies: "ADMIN" (approved admin), "CUSTOMER" (ordinary user),
// and anything else is treated as expired or forged.
const fake = vi.hoisted(() => {
  const users: Record<string, { uid: string; email: string; email_verified: boolean }> = {
    ADMIN: { uid: "a1", email: "katkekartik07@gmail.com", email_verified: true },
    CUSTOMER: { uid: "c1", email: "asha@example.com", email_verified: true },
  };
  return {
    auth: {
      verifyIdToken: async (t: string) => {
        if (t === "ADMIN_TOKEN") return users.ADMIN;
        if (t === "CUSTOMER_TOKEN") return users.CUSTOMER;
        throw new Error("invalid");
      },
      createSessionCookie: async (t: string) => (t === "ADMIN_TOKEN" ? "ADMIN" : "CUSTOMER"),
      verifySessionCookie: async (c: string) => {
        if (users[c]) return users[c];
        throw new Error("session-cookie-expired");
      },
    },
  };
});

vi.mock("@/lib/firebase-admin", () => ({
  getAdminAuth: async () => fake.auth,
  getAdminDb: async () => null,
}));
vi.mock("@/lib/customers-server", () => ({
  customerStore: { upsert: async () => ({ created: true }) },
}));

import { POST as sessionPost, DELETE as sessionDelete } from "@/app/api/auth/session/route";
import { GET as meGet } from "@/app/api/auth/me/route";
import { GET as adminMe } from "@/app/api/admin/me/route";

const BASE = "https://dhobixpert.example";
const json = (body: unknown, origin = BASE) =>
  new Request(`${BASE}/api/auth/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json", origin },
    body: JSON.stringify(body),
  });
const withCookie = (cookie?: string) =>
  new Request(`${BASE}/api/admin/me`, { headers: cookie ? { cookie: `dx_session=${cookie}` } : {} });

describe("POST /api/auth/session", () => {
  beforeAll(() => {
    delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  });

  it("refuses a cross-site request", async () => {
    const r = await sessionPost(json({ idToken: "CUSTOMER_TOKEN" }, "https://evil.example"));
    expect(r.status).toBe(403);
  });

  it("refuses a request with no Origin header", async () => {
    const r = await sessionPost(new Request(`${BASE}/api/auth/session`, { method: "POST", body: "{}" }));
    expect(r.status).toBe(403);
  });

  it("requires an ID token", async () => {
    expect((await sessionPost(json({}))).status).toBe(400);
  });

  it("creates an HttpOnly cookie for a customer", async () => {
    const r = await sessionPost(json({ idToken: "CUSTOMER_TOKEN", portal: "customer" }));
    expect(r.status).toBe(200);
    const setCookie = r.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("dx_session=CUSTOMER");
    expect(setCookie.toLowerCase()).toContain("httponly");
    expect(setCookie.toLowerCase()).toContain("samesite=lax");
    expect(await r.json()).toMatchObject({ ok: true, user: { email: "asha@example.com", isAdmin: false } });
  });

  it("refuses a non-admin on the admin portal with 403 and sets no cookie", async () => {
    const r = await sessionPost(json({ idToken: "CUSTOMER_TOKEN", portal: "admin" }));
    expect(r.status).toBe(403);
    expect(r.headers.get("set-cookie")).toBeNull();
  });

  it("creates an admin cookie for the approved account on the admin portal", async () => {
    const r = await sessionPost(json({ idToken: "ADMIN_TOKEN", portal: "admin" }));
    expect(r.status).toBe(200);
    expect(r.headers.get("set-cookie")).toContain("dx_session=ADMIN");
  });

  it("rejects a forged token with 401", async () => {
    expect((await sessionPost(json({ idToken: "FORGED", portal: "customer" }))).status).toBe(401);
  });
});

describe("DELETE /api/auth/session (logout)", () => {
  it("clears the cookie with Max-Age=0", async () => {
    const r = await sessionDelete(new Request(`${BASE}/api/auth/session`, { method: "DELETE", headers: { origin: BASE } }));
    expect(r.status).toBe(200);
    expect(r.headers.get("set-cookie")).toMatch(/dx_session=;.*Max-Age=0/i);
  });
  it("refuses a cross-site logout", async () => {
    const r = await sessionDelete(new Request(`${BASE}/api/auth/session`, { method: "DELETE", headers: { origin: "https://evil.example" } }));
    expect(r.status).toBe(403);
  });
});

describe("GET /api/auth/me", () => {
  it("returns null without a session", async () => {
    const r = await meGet(new Request(`${BASE}/api/auth/me`));
    expect(await r.json()).toEqual({ user: null });
  });
  it("returns the user for a valid session", async () => {
    const r = await meGet(new Request(`${BASE}/api/auth/me`, { headers: { cookie: "dx_session=CUSTOMER" } }));
    expect((await r.json()).user).toMatchObject({ email: "asha@example.com", isAdmin: false });
  });
  it("returns null for an expired session", async () => {
    const r = await meGet(new Request(`${BASE}/api/auth/me`, { headers: { cookie: "dx_session=OLD" } }));
    expect(await r.json()).toEqual({ user: null });
  });
});

describe("GET /api/admin/me (protected admin API)", () => {
  it("returns 401 with no session", async () => {
    const r = await adminMe(withCookie());
    expect(r.status).toBe(401);
  });
  it("returns 401 for an expired or forged session", async () => {
    expect((await adminMe(withCookie("OLD"))).status).toBe(401);
  });
  it("returns 403 for an ordinary signed-in customer", async () => {
    expect((await adminMe(withCookie("CUSTOMER"))).status).toBe(403);
  });
  it("returns 200 for the approved admin", async () => {
    const r = await adminMe(withCookie("ADMIN"));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ email: "katkekartik07@gmail.com" });
  });
});

describe("POST /api/auth/session: server configuration", () => {
  it("says the server is not configured, distinct from a client-side problem", async () => {
    vi.resetModules();
    vi.doMock("@/lib/firebase-admin", () => ({ getAdminAuth: async () => null, getAdminDb: async () => null }));
    const { POST } = await import("@/app/api/auth/session/route");
    const r = await POST(json({ idToken: "CUSTOMER_TOKEN", portal: "customer" }));
    expect(r.status).toBe(503);
    expect(await r.json()).toEqual({ error: "server-not-configured" });
    vi.doUnmock("@/lib/firebase-admin");
  });
});
