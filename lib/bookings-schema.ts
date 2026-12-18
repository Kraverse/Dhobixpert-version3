/** Shared booking collection name and stored record shape. */
export const BOOKINGS_COLLECTION = "bookings";

export type BookingRecord = {
  reference: string;
  status: "booked";
  pickupDate: string;
  pickupWindow: string;
  lines: { id: string; name: string; unit: string; rate: number; qty: number; total: number }[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  customer: { name: string; phone: string; address: string; pin: string; note: string };
};
