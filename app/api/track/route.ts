import { NextResponse } from "next/server";
import { isValidReference, normaliseReference } from "@/lib/reference";
import { lookupBooking } from "@/lib/bookings-admin";
import { rateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/track?ref=DX-261215-K7M2 returns minimal public progress for one booking. */
export async function GET(request: Request) {
  // Public bearer-reference lookup: keep attempts low to slow guessing, especially for legacy refs.
  const limited = await rateLimitResponse(request, { key: "tracking", limit: 10, windowMs: 5 * 60_000 });
  if (limited) return limited;
  const ref = new URL(request.url).searchParams.get("ref") ?? "";
  if (!isValidReference(ref)) {
    return NextResponse.json({ kind: "invalid" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  const result = await lookupBooking(normaliseReference(ref));
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
