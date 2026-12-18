import { NextRequest, NextResponse } from "next/server";
import { isSameOrigin } from "@/lib/auth-policy";
import { userFromRequest } from "@/lib/session";
import { authCookieOptions } from "@/lib/supabase-auth";
import { ensureAccount, ACCOUNT_MODE_COOKIE } from "@/lib/customers-server";
import type { AccountMode } from "@/lib/customers";
import { rateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };

/**
 * POST: a signed-in customer retries account setup after Firebase was unavailable.
 * Uses the same rules as sign-in. The uid comes only from the verified session.
 * The mode is the one remembered at sign-in (signup or login), defaulting to login.
 */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: noStore });
  const user = await userFromRequest(request);
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401, headers: noStore });
  const limited = await rateLimitResponse(request, { key: "account-retry", limit: 5, windowMs: 10 * 60_000, identity: user.uid });
  if (limited) return limited;

  const mode: AccountMode = request.cookies.get(ACCOUNT_MODE_COOKIE)?.value === "signup" ? "signup" : "login";
  const account = await ensureAccount(
    { uid: user.uid, email: user.email, name: user.name, picture: user.picture },
    mode,
  );

  if (account.kind === "unavailable") {
    return NextResponse.json({ kind: "unavailable" }, { status: 503, headers: noStore });
  }
  if (account.kind === "no-account" || account.kind === "ambiguous") {
    return NextResponse.json({ kind: account.kind }, { headers: noStore });
  }
  // Account is ready. The remembered mode is no longer needed.
  const response = NextResponse.json({ kind: account.kind }, { headers: noStore });
  response.cookies.set(ACCOUNT_MODE_COOKIE, "", authCookieOptions(0));
  return response;
}
