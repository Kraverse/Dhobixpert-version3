/**
 * Shared booking schema exports.
 * Booking creation is server-only through POST /api/bookings; browser Firestore writes are not supported.
 */
export { BOOKINGS_COLLECTION } from "./bookings-schema";
export type { BookingRecord } from "./bookings-schema";
