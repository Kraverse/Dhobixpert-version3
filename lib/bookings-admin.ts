import "server-only";
import { BOOKINGS_COLLECTION } from "./bookings-schema";
import { TRACK_STEPS } from "./tracking";
import { getAdminDb } from "./firebase-admin";

export type PublicBooking = {
  reference: string;
  stage: (typeof TRACK_STEPS)[number]["id"];
  stageLabel: string;
  pickupDate: string;
  pickupWindow: string;
  createdAt: string | null;
};
export type LookupResult =
  | { kind: "found"; booking: PublicBooking }
  | { kind: "not-found" }
  | { kind: "not-connected" }
  | { kind: "failed" };

/** Looks up one booking and returns the minimum fields needed for public progress tracking. */
export async function lookupBooking(reference: string): Promise<LookupResult> {
  try {
    const store = await getAdminDb();
    if (!store) return { kind: "not-connected" };
    const snap = await store.collection(BOOKINGS_COLLECTION).doc(reference).get();
    if (!snap.exists) return { kind: "not-found" };
    const data = snap.data() ?? {};
    // The canonical field is status, the one admin status updates write. Unknown values show as booked.
    const stage = (TRACK_STEPS.find((s) => s.id === data.status)?.id ?? "booked") as PublicBooking["stage"];
    const created = data.createdAt?.toDate?.() as Date | undefined;
    return {
      kind: "found",
      booking: {
        reference,
        stage,
        stageLabel: TRACK_STEPS.find((s) => s.id === stage)!.label,
        pickupDate: String(data.pickupDate ?? ""),
        pickupWindow: String(data.pickupWindow ?? ""),
        createdAt: created ? created.toISOString() : null,
      },
    };
  } catch (err) {
    // Do not log booking data or customer details from a failed lookup.
    const code = (err as { code?: unknown })?.code;
    console.error("Booking lookup failed", code ?? "unknown-error");
    return { kind: "failed" };
  }
}
