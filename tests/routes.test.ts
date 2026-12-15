import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// Supabase Auth is replaced by a fake /auth/v1/user endpoint, so these tests exercise the real
// verification rules in lib/supabase-auth.ts and the real route guards.
// Bearer tokens map to users; anything unknown is refused like an expired or forged token.
const USERS: Record<string, Record<string, unknown>> = {
  "tok-admin": {
    id: "a1", email: "katkekartik07@gmail.com", email_confirmed_at: "2026-01-01T00:00:00Z",
    app_metadata: { providers: ["google"] }, user_metadata: { full_name: "Kartik" },
  },
  "tok-customer": {
    id: "c1", email: "asha@example.com", email_confirmed_at: "2026-01-01T00:00:00Z",
    app_metadata: { providers: ["google"] }, user_metadata: { name: "Asha" },
  },
  "tok-unverified": { id: "u1", email: "new@example.com", app_metadata: { providers: ["google"] } },
  "tok-email-login": {
    id: "e1", email: "pw@example.com", email_confirmed_at: "2026-01-01T00:00:00Z",
    app_metadata: { providers: ["email"] },
  },
};

const SUPABASE_URL = "https://project.supabase.co";
const ORIGINAL_FETCH = globalThis.fetch;

beforeAll(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = SUPABASE_URL;
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url === `${SUPABASE_URL}/auth/v1/user`) {
      const auth = new Headers(init?.headers).get("Authorization") ?? "";
      const user = USERS[auth.replace("Bearer ", "")];
      return user
        ? new Response(JSON.stringify(user), { status: 200 })
        : new Response(JSON.stringify({ message: "invalid JWT" }), { status: 401 });
    }
    throw new Error(`unexpected fetch in test: ${url}`);
  }) as typeof fetch;
});

afterAll(() => {
  globalThis.fetch = ORIGINAL_FETCH;
});

import { DELETE as sessionDelete } from "@/app/api/auth/session/route";
import { GET as meGet } from "@/app/api/auth/me/route";
import { GET as adminMe } from "@/app/api/admin/me/route";
import { accessTokenExpiresSoon } from "@/lib/supabase-auth";

const BASE = "https://dhobixpert.example";
const withAccess = (token?: string, path = "/api/auth/me") =>
  new Request(`${BASE}${path}`, { headers: token ? { cookie: `dx_sb_access=${token}` } : {} });

describe("DELETE /api/auth/session (logout)", () => {
  it("clears both Supabase cookies on a same-site request", async () => {
    const r = await sessionDelete(new Request(`${BASE}/api/auth/session`, { method: "DELETE", headers: { origin: BASE } }));
    expect(r.status).toBe(200);
    const cookies = r.headers.get("set-cookie") ?? "";
    expect(cookies).toMatch(/dx_sb_access=;.*Max-Age=0/i);
    expect(cookies).toMatch(/dx_sb_refresh=;.*Max-Age=0/i);
  });

  it("refuses a cross-site logout", async () => {
    const r = await sessionDelete(new Request(`${BASE}/api/auth/session`, { method: "DELETE", headers: { origin: "https://evil.example" } }));
    expect(r.status).toBe(403);
  });
});

describe("GET /api/auth/me", () => {
  it("returns null without a cookie", async () => {
    expect(await (await meGet(withAccess())).json()).toEqual({ user: null });
  });

  it("returns the verified Google customer", async () => {
    const body = await (await meGet(withAccess("tok-customer"))).json();
    expect(body.user).toMatchObject({ uid: "c1", email: "asha@example.com", isAdmin: false });
  });

  it("returns null for an unverified email", async () => {
    expect(await (await meGet(withAccess("tok-unverified"))).json()).toEqual({ user: null });
  });

  it("returns null for an account that did not sign in with Google", async () => {
    expect(await (await meGet(withAccess("tok-email-login"))).json()).toEqual({ user: null });
  });

  it("returns null for a forged or expired token", async () => {
    expect(await (await meGet(withAccess("forged"))).json()).toEqual({ user: null });
  });
});

describe("GET /api/admin/me (protected admin API)", () => {
  it("returns 401 without a session", async () => {
    expect((await adminMe(withAccess(undefined, "/api/admin/me"))).status).toBe(401);
  });

  it("returns 401 for an expired or forged token", async () => {
    expect((await adminMe(withAccess("forged", "/api/admin/me"))).status).toBe(401);
  });

  it("returns 401 for an unverified admin email", async () => {
    const r = await adminMe(new Request(`${BASE}/api/admin/me`, { headers: { cookie: "dx_sb_access=tok-unverified" } }));
    expect(r.status).toBe(401);
  });

  it("returns 403 for an ordinary signed-in customer", async () => {
    expect((await adminMe(withAccess("tok-customer", "/api/admin/me"))).status).toBe(403);
  });

  it("returns 200 for the approved admin account", async () => {
    const r = await adminMe(withAccess("tok-admin", "/api/admin/me"));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ email: "katkekartik07@gmail.com" });
  });
});

describe("access token freshness", () => {
  const jwt = (exp: number) => `h.${Buffer.from(JSON.stringify({ exp })).toString("base64url")}.s`;
  it("treats a token expiring within a minute as needing a refresh", () => {
    expect(accessTokenExpiresSoon(jwt(Math.floor(Date.now() / 1000) + 30))).toBe(true);
  });
  it("leaves a token with plenty of life alone", () => {
    expect(accessTokenExpiresSoon(jwt(Math.floor(Date.now() / 1000) + 3600))).toBe(false);
  });
  it("treats a malformed token as needing a refresh", () => {
    expect(accessTokenExpiresSoon("not-a-jwt")).toBe(true);
  });
});

import { NextRequest } from "next/server";
import { GET as loginStart } from "@/app/auth/login/route";
import { GET as oauthCallback } from "@/app/auth/callback/route";

/** The redirect_to value Supabase is asked to return to, read from the authorize URL. */
const redirectToOf = (location: string) => new URL(location).searchParams.get("redirect_to");

describe("OAuth start: the callback stays on the deployment where login began", () => {
  const PREVIEW = "https://dhobyexpert-git-feature-supabase-kk1dgca-5078s-projects.vercel.app";
  const PRODUCTION = "https://dhobixpert.com";

  it("returns a Preview login to the Preview deployment, with no query string", async () => {
    const r = await loginStart(new NextRequest(`${PREVIEW}/auth/login?portal=admin`));
    expect(redirectToOf(r.headers.get("location") ?? "")).toBe(`${PREVIEW}/auth/callback`);
  });

  it("returns a Production login to dhobixpert.com, with no query string", async () => {
    const r = await loginStart(new NextRequest(`${PRODUCTION}/auth/login?portal=customer`));
    expect(redirectToOf(r.headers.get("location") ?? "")).toBe(`${PRODUCTION}/auth/callback`);
  });

  it("never sends a Preview login back to production, whatever the request host", async () => {
    const r = await loginStart(new NextRequest(`${PREVIEW}/auth/login?portal=customer`));
    expect(redirectToOf(r.headers.get("location") ?? "")).not.toContain("dhobixpert.com");
  });

  it("stores the portal and PKCE verifier in cookies on the same host", async () => {
    const r = await loginStart(new NextRequest(`${PREVIEW}/auth/login?portal=admin`));
    const cookies = r.headers.get("set-cookie") ?? "";
    expect(cookies).toMatch(/dx_sb_portal=admin/);
    expect(cookies).toMatch(/dx_sb_pkce=/);
  });
});

describe("OAuth callback guards", () => {
  it("refuses a callback with no PKCE verifier cookie (reused or foreign code)", async () => {
    const r = await oauthCallback(new NextRequest("https://dhobixpert.com/auth/callback?code=abc"));
    expect(r.headers.get("location")).toMatch(/\/login\?error=oauth$/);
  });

  it("refuses an admin callback with no code", async () => {
    const r = await oauthCallback(new NextRequest("https://dhobixpert.com/auth/callback", { headers: { cookie: "dx_sb_portal=admin; dx_sb_pkce=v" } }));
    expect(r.headers.get("location")).toMatch(/\/admin\/login\?error=oauth$/);
  });
});
