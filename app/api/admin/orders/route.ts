import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/session";
import { listRecentOrders } from "@/lib/admin-orders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET: recent bookings for the admin dashboard. Admin session required (401 / 403 otherwise). */
export async function GET(request: Request) {
  const guard = await requireAdminApi(request);
  if (!guard.ok) return guard.response;
  const result = await listRecentOrders();
  const status = result.kind === "ok" ? 200 : result.kind === "not-connected" ? 503 : 500;
  return NextResponse.json(result, { status, headers: { "Cache-Control": "no-store" } });
}
