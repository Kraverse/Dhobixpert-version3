import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { getAdminAuth } from "./firebase-admin";
import { SESSION_COOKIE_NAME, readCookie } from "./auth-policy";
import { userFromSessionCookie, type SessionUser } from "./session-core";

const noStore = { "Cache-Control": "no-store" };

async function userFromValue(value: string | undefined): Promise<SessionUser | null> {
  if (!value) return null;
  const auth = await getAdminAuth();
  if (!auth) return null;
  return userFromSessionCookie(auth, value);
}

/** The signed-in user for a route handler request, or null. */
export async function userFromRequest(request: Request): Promise<SessionUser | null> {
  return userFromValue(readCookie(request.headers.get("cookie"), SESSION_COOKIE_NAME));
}

/** The signed-in user for a server component, or null. */
export async function currentPageUser(): Promise<SessionUser | null> {
  return userFromValue((await cookies()).get(SESSION_COOKIE_NAME)?.value);
}

/** Guards admin pages. Redirects anyone without a verified allowlisted session. */
export async function requireAdminPage(): Promise<SessionUser> {
  const user = await currentPageUser();
  if (!user) redirect("/admin/login");
  if (!user.isAdmin) redirect("/admin/login?error=forbidden");
  return user;
}

/** Guards admin APIs. Returns a 401 or 403 JSON response instead of data. */
export async function requireAdminApi(
  request: Request,
): Promise<{ ok: true; user: SessionUser } | { ok: false; response: NextResponse }> {
  const user = await userFromRequest(request);
  if (!user) {
    return { ok: false, response: NextResponse.json({ error: "unauthenticated" }, { status: 401, headers: noStore }) };
  }
  if (!user.isAdmin) {
    return { ok: false, response: NextResponse.json({ error: "forbidden" }, { status: 403, headers: noStore }) };
  }
  return { ok: true, user };
}
