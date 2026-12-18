import { NextResponse } from "next/server";
import { isSameOrigin } from "@/lib/auth-policy";
import { requireAdminApi } from "@/lib/session";
import { advanceOrderStatus } from "@/lib/admin-orders";
import { isValidReference, normaliseReference } from "@/lib/reference";
import { rateLimitResponse } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/read-json-body";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };

/**
 * POST: move one booking one stage forward. Body: { "from": "<stage>", "to": "<next stage>" }.
 * Admin session and same-origin required. The stage check happens in the database transaction.
 */
export async function POST(request: Request, { params }: { params: Promise<{ reference: string }> }) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: noStore });
  const guard = await requireAdminApi(request);
  if (!guard.ok) return guard.response;
  const limited = await rateLimitResponse(request, { key: "admin-order-status", limit: 30, windowMs: 60_000, identity: guard.user.email });
  if (limited) return limited;

  const { reference } = await params;
  if (!isValidReference(reference)) {
    return NextResponse.json({ kind: "invalid" }, { status: 400, headers: noStore });
  }

  const parsed = await readJsonBody(request, 4_096);
  if (parsed.kind === "too-large") return NextResponse.json({ kind: "too-large" }, { status: 413, headers: noStore });
  if (parsed.kind === "invalid" || !parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) {
    return NextResponse.json({ kind: "invalid" }, { status: 400, headers: noStore });
  }
  const input = parsed.value as { from?: unknown; to?: unknown; overrideReason?: unknown };
  if (typeof input.from !== "string" || typeof input.to !== "string") {
    return NextResponse.json({ kind: "invalid" }, { status: 400, headers: noStore });
  }

  let paymentOverride: { reason: string; approvedBy: string } | undefined;
  if (input.overrideReason !== undefined) {
    if (typeof input.overrideReason !== "string" || input.overrideReason.trim().length < 8 || input.overrideReason.trim().length > 240) {
      return NextResponse.json({ kind: "invalid-override-reason" }, { status: 422, headers: noStore });
    }
    if (!guard.user.isOwner) return NextResponse.json({ error: "owner-required" }, { status: 403, headers: noStore });
    paymentOverride = { reason: input.overrideReason.trim(), approvedBy: guard.user.email };
  }

  const result = await advanceOrderStatus(normaliseReference(reference), input.from, input.to, paymentOverride);
  const status =
    result.kind === "ok" ? 200
    : result.kind === "invalid" ? 422
    : result.kind === "not-found" ? 404
    : result.kind === "conflict" || result.kind === "payment-required" ? 409
    : result.kind === "not-connected" ? 503
    : 500;
  return NextResponse.json(result, { status, headers: noStore });
}
