import { NextResponse } from "next/server";
import { isValidReference, normaliseReference } from "@/lib/reference";
import { lookupBooking } from "@/lib/bookings-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/track?ref=DX-261215-K7M2 returns the public status of one booking. */
export async function GET(request: Request) {
  const ref = new URL(request.url).searchParams.get("ref") ?? "";
  if (!isValidReference(ref)) {
    return NextResponse.json({ kind: "invalid" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  const result = await lookupBooking(normaliseReference(ref));
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
