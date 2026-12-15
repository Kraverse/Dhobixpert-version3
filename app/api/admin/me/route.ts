import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET: protected admin API. Returns 401 without a session and 403 for any non-admin account. */
export async function GET(request: Request) {
  const guard = await requireAdminApi(request);
  if (!guard.ok) return guard.response;
  return NextResponse.json({ email: guard.user.email }, { headers: { "Cache-Control": "no-store" } });
}
