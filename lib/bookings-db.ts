import { isFirebaseConfigured, firebaseConfig } from "./firebase";
import type { Details } from "./details";

/** What is stored for each booking. Prices are copied at booking time. */
export type BookingRecord = {
  reference: string;
  status: "booked";
  pickupDate: string; // YYYY-MM-DD
  pickupWindow: string;
  lines: { id: string; name: string; unit: string; rate: number; qty: number; total: number }[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  customer: { name: string; phone: string; address: string; pin: string; note: string };
};

export type SaveResult = { ok: true } | { ok: false; reason: "not-connected" | "failed" };

export const BOOKINGS_COLLECTION = "bookings";

/**
 * Saves a booking to Firestore. Never throws: the caller always continues to WhatsApp,
 * so a database problem never stops a customer from booking.
 */
export async function saveBooking(record: BookingRecord): Promise<SaveResult> {
  if (!isFirebaseConfigured()) return { ok: false, reason: "not-connected" };
  try {
    const { initializeApp, getApps } = await import("firebase/app");
    const { getFirestore, doc, setDoc, serverTimestamp } = await import("firebase/firestore");
    const app = getApps()[0] ?? initializeApp(firebaseConfig as Record<string, string>);
    await setDoc(doc(getFirestore(app), BOOKINGS_COLLECTION, record.reference), {
      ...record,
      createdAt: serverTimestamp(),
    });
    return { ok: true };
  } catch (err) {
    console.error("Could not save booking", err);
    return { ok: false, reason: "failed" };
  }
}

/** Keeps only the customer fields that are stored (no extra data from the form). */
export const customerOf = (d: Details) => ({
  name: d.name.trim(),
  phone: d.phone.replace(/\D/g, "").slice(-10),
  address: d.address.trim(),
  pin: d.pin.trim(),
  note: d.note.trim(),
});
