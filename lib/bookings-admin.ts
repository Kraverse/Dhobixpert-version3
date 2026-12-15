import "server-only";
import { BOOKINGS_COLLECTION } from "./bookings-db";
import { TRACK_STEPS } from "./tracking";

/**
 * Server-side reads of bookings, using a Firebase service account.
 * Set FIREBASE_SERVICE_ACCOUNT_JSON to the full JSON key (one line) in .env.local or Vercel.
 * Never send this key to the browser, and never return customer phone or address from here.
 */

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

async function db() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw || !process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) return null;
  const { cert, getApps, initializeApp } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");
  const app =
    getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(raw)), projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID });
  return getFirestore(app);
}

/** Looks up one booking by reference and returns only what a customer may see. */
export async function lookupBooking(reference: string): Promise<LookupResult> {
  try {
    const store = await db();
    if (!store) return { kind: "not-connected" };
    const snap = await store.collection(BOOKINGS_COLLECTION).doc(reference).get();
    if (!snap.exists) return { kind: "not-found" };
    const data = snap.data() ?? {};
    // "booked" is the only stage set so far; staff will set later stages in Phase 5.
    const stage = (TRACK_STEPS.find((s) => s.id === data.stage)?.id ?? "booked") as PublicBooking["stage"];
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
