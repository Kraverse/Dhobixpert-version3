/** The order stages shown to the customer, in order. */
export const TRACK_STEPS = [
  { id: "booked", label: "Booked", text: "We have your booking." },
  { id: "scheduled", label: "Pickup scheduled", text: "Pickup day and time are confirmed." },
  { id: "picked", label: "Picked up", text: "We have collected your laundry." },
  { id: "cleaning", label: "Being cleaned", text: "Your items are being washed or cleaned." },
  { id: "ready", label: "Ready", text: "Your order is ready for delivery." },
  { id: "delivered", label: "Delivered", text: "Your order is back with you." },
] as const;
