import { NextResponse } from "next/server";
import { isSameOrigin } from "@/lib/auth-policy";
import { requireAdminApi } from "@/lib/session";
import { recordOrderPayment, type PaymentMethod } from "@/lib/admin-payments";
import { isValidReference, normaliseReference } from "@/lib/reference";
import { rateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: noStore });
  const guard = await requireAdminApi(request);
  if (!guard.ok) return guard.response;
  const limited = await rateLimitResponse(request, { key: "admin-payment-write", limit: 20, windowMs: 60_000, identity: guard.user.email });
  if (limited) return limited;

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ kind: "invalid" }, { status: 400, headers: noStore });
  }
  const input = (body ?? {}) as { reference?: unknown; amount?: unknown; method?: unknown; note?: unknown };
  if (typeof input.reference !== "string" || !isValidReference(input.reference)
    || typeof input.amount !== "number"
    || (input.method !== "cod" && input.method !== "upi" && input.method !== "online")
    || (input.note !== undefined && typeof input.note !== "string")) {
    return NextResponse.json({ kind: "invalid" }, { status: 400, headers: noStore });
  }

  const result = await recordOrderPayment({
    reference: normaliseReference(input.reference),
    amount: input.amount,
    method: input.method as PaymentMethod,
    note: typeof input.note === "string" ? input.note.trim() : "",
    recordedBy: guard.user.email,
  });
  const status = result.kind === "ok" ? 200
    : result.kind === "not-found" ? 404
    : result.kind === "overpayment" ? 409
    : result.kind === "invalid" ? 422
    : result.kind === "not-connected" ? 503 : 500;
  return NextResponse.json(result, { status, headers: noStore });
}
