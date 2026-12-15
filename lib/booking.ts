import { formatRupees, type buildQuote } from "./pricing";
import { normaliseMobile, type Details } from "./details";
import { formatPickupDay } from "./schedule";
import { SITE, whatsappLink } from "./site";

type Quote = ReturnType<typeof buildQuote>;

/** The message sent to WhatsApp when the customer submits a booking. */
export function buildBookingMessage(quote: Quote, pickupIso: string, d: Details): string {
  const items = quote.lines.map((l) => `- ${l.name}: ${l.qty} ${l.unit} (${formatRupees(l.total)})`);
  return [
    "Hi DhobiXpert, I'd like to book a pickup.",
    "",
    "*Services*",
    ...items,
    `Estimated total: ${formatRupees(quote.total)} (delivery ${formatRupees(SITE.deliveryFee)})`,
    "",
    `*Pickup day:* ${formatPickupDay(pickupIso)}, ${SITE.pickupWindow}`,
    "",
    "*Customer*",
    `Name: ${d.name.trim()}`,
    `Mobile: +91 ${normaliseMobile(d.phone)}`,
    `Address: ${d.address.trim()}`,
    `PIN: ${d.pin.trim()}`,
    ...(d.note.trim() ? [`Note: ${d.note.trim()}`] : []),
  ].join("\n");
}

export const bookingLink = (quote: Quote, pickupIso: string, d: Details) =>
  whatsappLink(buildBookingMessage(quote, pickupIso, d));
