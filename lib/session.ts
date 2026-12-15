import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { ACCESS_COOKIE, userFromCookieHeader, type SessionUser } from "./supabase-auth";

const noStore = { "Cache-Control": "no-store" };

export async function userFromRequest(request: Request): Promise<SessionUser | null> {
  return userFromCookieHeader(request.headers.get("cookie"));
}

export async function currentPageUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const access = jar.get(ACCESS_COOKIE)?.value;
  if (!access) return null;
  return userFromCookieHeader(`${ACCESS_COOKIE}=${encodeURIComponent(access)}`);
}

export async function requireAdminPage(): Promise<SessionUser> {
  const user = await currentPageUser();
  if (!user) redirect("/admin/login");
  if (!user.isAdmin) redirect("/admin/login?error=forbidden");
  return user;
}

export async function requireAdminApi(request: Request): Promise<{ ok: true; user: SessionUser } | { ok: false; response: NextResponse }> {
  const user = await userFromRequest(request);
  if (!user) return { ok: false, response: NextResponse.json({ error: "unauthenticated" }, { status: 401, headers: noStore }) };
  if (!user.isAdmin) return { ok: false, response: NextResponse.json({ error: "forbidden" }, { status: 403, headers: noStore }) };
  return { ok: true, user };
}
