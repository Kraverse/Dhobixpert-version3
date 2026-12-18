import { NextResponse } from "next/server";
import { isSameOrigin } from "@/lib/auth-policy";
import { requireAdminApi } from "@/lib/session";
import { recordOrderPayment, isValidPaymentRequestId, type PaymentMethod } from "@/lib/admin-payments";
import { isValidReference, normaliseReference } from "@/lib/reference";
import { rateLimitResponse } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/read-json-body";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: noStore });
  const guard = await requireAdminApi(request);
  if (!guard.ok) return guard.response;
  const limited = await rateLimitResponse(request, { key: "admin-payment-write", limit: 20, windowMs: 60_000, identity: guard.user.email });
  if (limited) return limited;

  const parsed = await readJsonBody(request, 4_096);
  if (parsed.kind === "too-large") return NextResponse.json({ kind: "too-large" }, { status: 413, headers: noStore });
  if (parsed.kind === "invalid" || !parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) {
    return NextResponse.json({ kind: "invalid" }, { status: 400, headers: noStore });
  }
  const input = parsed.value as { reference?: unknown; requestId?: unknown; amount?: unknown; method?: unknown; note?: unknown };
  if (typeof input.reference !== "string" || !isValidReference(input.reference)
    || !isValidPaymentRequestId(input.requestId)
    || typeof input.amount !== "number"
    || (input.method !== "cod" && input.method !== "upi" && input.method !== "online")
    || (input.note !== undefined && typeof input.note !== "string")) {
    return NextResponse.json({ kind: "invalid" }, { status: 400, headers: noStore });
  }

  const result = await recordOrderPayment({
    reference: normaliseReference(input.reference),
    requestId: input.requestId,
    amount: input.amount,
    method: input.method as PaymentMethod,
    note: typeof input.note === "string" ? input.note.trim() : "",
    recordedBy: guard.user.email,
  });
  const status = result.kind === "ok" ? 200
    : result.kind === "not-found" ? 404
    : result.kind === "overpayment" || result.kind === "idempotency-conflict" ? 409
    : result.kind === "invalid" ? 422
    : result.kind === "not-connected" ? 503 : 500;
  return NextResponse.json(result, { status, headers: noStore });
}
