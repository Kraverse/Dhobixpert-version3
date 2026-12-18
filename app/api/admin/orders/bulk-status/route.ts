import { NextResponse } from "next/server";
import { isSameOrigin } from "@/lib/auth-policy";
import { requireAdminApi } from "@/lib/session";
import { BOOKINGS_COLLECTION } from "@/lib/bookings-db";
import { getAdminDb } from "@/lib/firebase-admin";
import { advanceOrderStatus } from "@/lib/admin-orders";
import { nextStatus } from "@/lib/admin-orders-core";
import { TRACK_STEPS } from "@/lib/tracking";
import { rateLimitResponse } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/read-json-body";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const MAX_DAILY_ORDERS = 400;
const validDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
const validStage = (value: unknown): value is string => typeof value === "string" && TRACK_STEPS.some((s) => s.id === value);

async function ordersForDate(pickupDate: string) {
  const db = await getAdminDb();
  if (!db) return null;
  const snap = await db.collection(BOOKINGS_COLLECTION).where("pickupDate", "==", pickupDate).limit(MAX_DAILY_ORDERS + 1).get();
  if (snap.size > MAX_DAILY_ORDERS) return { tooMany: true as const, docs: [] };
  return { tooMany: false as const, docs: snap.docs };
}

export async function GET(request: Request) {
  const guard = await requireAdminApi(request);
  if (!guard.ok) return guard.response;
  const limited = await rateLimitResponse(request, { key: "admin-bulk-read", limit: 30, windowMs: 60_000, identity: guard.user.email });
  if (limited) return limited;
  const date = new URL(request.url).searchParams.get("pickupDate");
  if (!validDate(date)) return NextResponse.json({ kind: "invalid" }, { status: 400, headers: noStore });
  try {
    const result = await ordersForDate(date);
    if (!result) return NextResponse.json({ kind: "not-connected" }, { status: 503, headers: noStore });
    if (result.tooMany) return NextResponse.json({ kind: "too-many" }, { status: 413, headers: noStore });
    const byStatus: Record<string, number> = {};
    for (const doc of result.docs) {
      const status = String(doc.data().status ?? "unknown");
      byStatus[status] = (byStatus[status] ?? 0) + 1;
    }
    return NextResponse.json({ kind: "ok", total: result.docs.length, byStatus }, { headers: noStore });
  } catch (error) {
    console.error("Bulk order preview failed", error);
    return NextResponse.json({ kind: "failed" }, { status: 500, headers: noStore });
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: noStore });
  const guard = await requireAdminApi(request);
  if (!guard.ok) return guard.response;
  const limited = await rateLimitResponse(request, { key: "admin-bulk-write", limit: 5, windowMs: 60_000, identity: guard.user.email });
  if (limited) return limited;
  const parsed = await readJsonBody(request, 4_096);
  if (parsed.kind === "too-large") return NextResponse.json({ kind: "too-large" }, { status: 413, headers: noStore });
  if (parsed.kind === "invalid" || !parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) {
    return NextResponse.json({ kind: "invalid" }, { status: 400, headers: noStore });
  }
  const input = parsed.value as { pickupDate?: unknown; mode?: unknown; targetStatus?: unknown };
  if (!validDate(input.pickupDate) || (input.mode !== "next" && input.mode !== "set") ||
      (input.mode === "set" && !validStage(input.targetStatus))) {
    return NextResponse.json({ kind: "invalid" }, { status: 400, headers: noStore });
  }
  try {
    const result = await ordersForDate(input.pickupDate);
    if (!result) return NextResponse.json({ kind: "not-connected" }, { status: 503, headers: noStore });
    if (result.tooMany) return NextResponse.json({ kind: "too-many" }, { status: 413, headers: noStore });

    let updated = 0;
    let paymentBlocked = 0;
    let changedDuringRun = 0;
    let notEligible = 0;
    for (const doc of result.docs) {
      const from = String(doc.data().status ?? "unknown");
      const to = input.mode === "next" ? nextStatus(from) : String(input.targetStatus);
      if (!to || nextStatus(from) !== to) { notEligible++; continue; }
      const outcome = await advanceOrderStatus(doc.id, from, to);
      if (outcome.kind === "ok") updated++;
      else if (outcome.kind === "payment-required") paymentBlocked++;
      else if (outcome.kind === "conflict") changedDuringRun++;
      else notEligible++;
    }
    return NextResponse.json({ kind: "ok", total: result.docs.length, updated, paymentBlocked, changedDuringRun, notEligible }, { headers: noStore });
  } catch (error) {
    console.error("Bulk order status update failed", error);
    return NextResponse.json({ kind: "failed" }, { status: 500, headers: noStore });
  }
}
