import { NextResponse } from "next/server";
import { getAdminAuth } from "@/lib/firebase-admin";
import { customerStore } from "@/lib/customers-server";
import { upsertCustomerProfile } from "@/lib/customers";
import { isSameOrigin, parsePortal, SESSION_COOKIE_NAME, sessionCookieOptions } from "@/lib/auth-policy";
import { publicUser, startSession } from "@/lib/session-core";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };
const secure = process.env.NODE_ENV === "production";

/**
 * POST: exchanges a fresh Firebase ID token for an HttpOnly session cookie.
 * Creates the customer profile on first login. Admin-portal logins from non-allowlisted
 * accounts get a 403 and no cookie.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403, headers: noStore });
  }
  const body = (await request.json().catch(() => null)) as { idToken?: unknown; portal?: unknown } | null;
  const idToken = typeof body?.idToken === "string" ? body.idToken : "";
  if (!idToken) {
    return NextResponse.json({ error: "missing-token" }, { status: 400, headers: noStore });
  }
  const auth = await getAdminAuth();
  if (!auth) {
    return NextResponse.json({ error: "server-not-configured" }, { status: 503, headers: noStore });
  }

  const result = await startSession(auth, idToken, parsePortal(body?.portal));
  if (!result.ok) {
    return NextResponse.json({ error: result.reason }, { status: result.status, headers: noStore });
  }

  try {
    await upsertCustomerProfile(customerStore, result.user);
  } catch (err) {
    console.error("Customer profile could not be saved", err);
    return NextResponse.json({ error: "profile-failed" }, { status: 503, headers: noStore });
  }

  const response = NextResponse.json({ ok: true, user: publicUser(result.user) }, { headers: noStore });
  response.cookies.set(SESSION_COOKIE_NAME, result.cookie, sessionCookieOptions(result.maxAgeMs, secure));
  return response;
}

/** DELETE: logs out by clearing the cookie. */
export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403, headers: noStore });
  }
  const response = NextResponse.json({ ok: true }, { headers: noStore });
  response.cookies.set(SESSION_COOKIE_NAME, "", sessionCookieOptions(0, secure));
  return response;
}
