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
 * Firestore keeps waiting when the network is down instead of failing, so the save
 * gets a time limit. After it, the customer sees an error and nothing is sent.
 */
export const SAVE_TIMEOUT_MS = 10000;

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
    const write = setDoc(doc(getFirestore(app), BOOKINGS_COLLECTION, record.reference), {
      ...record,
      createdAt: serverTimestamp(),
    });
    let timer: ReturnType<typeof setTimeout> | undefined;
    const limit = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("Timed out saving booking")), SAVE_TIMEOUT_MS);
    });
    try {
      await Promise.race([write, limit]);
    } finally {
      clearTimeout(timer);
    }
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
