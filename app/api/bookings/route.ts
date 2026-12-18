import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { isSameOrigin } from "@/lib/auth-policy";
import { validateBookingInput } from "@/lib/booking-core";
import { BOOKINGS_COLLECTION, type BookingRecord } from "@/lib/bookings-schema";
import { makeSecureReference } from "@/lib/booking-reference-server";
import { getAdminDb } from "@/lib/firebase-admin";
import { getBookingServiceCatalog } from "@/lib/service-catalog";
import { SITE } from "@/lib/site";
import type { buildQuote } from "@/lib/pricing";
import { rateLimitResponse } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/read-json-body";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

function quoteMatches(candidate: unknown, quote: ReturnType<typeof buildQuote>): boolean {
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) return false;
  const value = candidate as Record<string, unknown>;
  if (value.subtotal !== quote.subtotal || value.deliveryFee !== quote.deliveryFee
    || value.total !== quote.total || !Array.isArray(value.lines) || value.lines.length !== quote.lines.length) return false;
  const lines = value.lines;
  return quote.lines.every((line, index) => {
    const item = lines[index];
    if (!item || typeof item !== "object" || Array.isArray(item)) return false;
    const row = item as Record<string, unknown>;
    return row.id === line.id && row.name === line.name && row.unit === line.unit
      && row.rate === line.rate && row.qty === line.qty && row.total === line.total;
  });
}

/** Creates a booking using only server-authoritative service rates and business settings. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ kind: "forbidden" }, { status: 403, headers: noStore });
  const limited = await rateLimitResponse(request, { key: "booking", limit: 5, windowMs: 10 * 60_000 });
  if (limited) return limited;
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return NextResponse.json({ kind: "invalid-content-type" }, { status: 415, headers: noStore });
  }

  const parsed = await readJsonBody(request, 16_384);
  if (parsed.kind === "too-large") return NextResponse.json({ kind: "too-large" }, { status: 413, headers: noStore });
  if (parsed.kind === "invalid") return NextResponse.json({ kind: "invalid-body" }, { status: 400, headers: noStore });
  const raw = parsed.value;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return NextResponse.json({ kind: "invalid-body" }, { status: 400, headers: noStore });
  }

  const catalogue = await getBookingServiceCatalog();
  if (catalogue.kind !== "ok") return NextResponse.json({ kind: "catalogue-unavailable" }, { status: 503, headers: noStore });
  const checked = validateBookingInput(raw, catalogue.services);
  if (!checked.ok) return NextResponse.json({ kind: checked.reason }, { status: 422, headers: noStore });

  const body = raw as Record<string, unknown>;
  const quote = checked.value.quote;
  if (!quoteMatches(body.displayedQuote, quote) && !quoteMatches(body.confirmQuote, quote)) {
    return NextResponse.json({ kind: "price-confirmation-required", quote }, { status: 409, headers: noStore });
  }

  const db = await getAdminDb();
  if (!db) return NextResponse.json({ kind: "database-unavailable" }, { status: 503, headers: noStore });
  const record: Omit<BookingRecord, "reference"> = {
    status: "booked",
    pickupDate: checked.value.pickupDate,
    pickupWindow: SITE.pickupWindow,
    lines: quote.lines.map(({ id, name, unit, rate, qty, total }) => ({ id, name, unit, rate, qty, total })),
    subtotal: quote.subtotal,
    deliveryFee: quote.deliveryFee,
    total: quote.total,
    customer: checked.value.customer,
  };

  for (let attempt = 0; attempt < 5; attempt++) {
    const reference = makeSecureReference();
    try {
      await db.collection(BOOKINGS_COLLECTION).doc(reference).create({
        reference,
        ...record,
        createdAt: FieldValue.serverTimestamp(),
      });
      return NextResponse.json({
        kind: "ok",
        reference,
        quote,
        pickupDate: checked.value.pickupDate,
        pickupWindow: SITE.pickupWindow,
      }, { headers: noStore });
    } catch (error) {
      const code = (error as { code?: unknown })?.code;
      if (code === 6 || code === "already-exists") continue;
      console.error("Booking creation failed", code ?? "unknown-error");
      return NextResponse.json({ kind: "save-failed" }, { status: 500, headers: noStore });
    }
  }
  return NextResponse.json({ kind: "reference-generation-failed" }, { status: 503, headers: noStore });
}
