import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/session";
import { listRecentOrders, searchOrders } from "@/lib/admin-orders";
import { rateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET: bookings for the admin dashboard. Admin session required (401 / 403 otherwise).
 * Optional `?q=` searches by booking reference, customer name, or phone number.
 * Without `q` the response is the latest bookings, as before.
 */
export async function GET(request: Request) {
  const guard = await requireAdminApi(request);
  if (!guard.ok) return guard.response;
  const limited = await rateLimitResponse(request, { key: "admin-orders-read", limit: 60, windowMs: 60_000, identity: guard.user.email });
  if (limited) return limited;
  const q = new URL(request.url).searchParams.get("q");
  const result = q !== null && q.trim() !== "" ? await searchOrders(q) : await listRecentOrders();
  const status = result.kind === "ok" ? 200 : result.kind === "not-connected" ? 503 : 500;
  return NextResponse.json(result, { status, headers: { "Cache-Control": "no-store" } });
}
