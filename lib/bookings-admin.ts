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
  lines: { name: string; qty: number; unit: string }[];
  total: number;
  createdAt: string | null;
};
export type LookupResult =
  | { kind: "found"; booking: PublicBooking }
  | { kind: "not-found" }
  | { kind: "not-connected" }
  | { kind: "failed" };

/** Looks up one booking by reference and returns only what a customer may see. */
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
        lines: (data.lines ?? []).map((l: { name: string; qty: number; unit: string }) => ({
          name: String(l.name),
          qty: Number(l.qty),
          unit: String(l.unit),
        })),
        total: Number(data.total ?? 0),
        createdAt: created ? created.toISOString() : null,
      },
    };
  } catch (err) {
    console.error("Booking lookup failed", err);
    return { kind: "failed" };
  }
}
