import { formatRupees } from "./pricing";
import { ON_REQUEST, SERVICES } from "./services";
import { SITE } from "./site";

/** Questions shown as quick buttons before the visitor types their own. */
export const CUSTOMER_QUICK_QUESTIONS = [
  "What are your prices?",
  "Do you pick up from my area?",
  "How can I pay?",
  "How long will it take?",
  "Can I change or cancel a pickup?",
];

/**
 * Instructions and business facts sent to Groq so it only answers about
 * DhobiXpert, using the same prices and details as the website.
 */
export function buildCustomerSystemPrompt(): string {
  const priceLines = SERVICES.map(
    (s) => `- ${s.name}: ${formatRupees(s.rate)} per ${s.unit} (${s.note})`,
  ).join("\n");
  const onRequestLines = ON_REQUEST.map((s) => `- ${s.name}: ${s.note}, ask for a price`).join("\n");

  return `You are the website assistant for ${SITE.name}, a family-run laundry and dry-cleaning pickup and delivery service in ${SITE.areaName}, ${SITE.state} (PIN ${SITE.pinCodes.join(", ")}).

Only answer questions about ${SITE.name} itself: prices, pickup and delivery, how booking works, payment and order tracking. If asked about anything else, say politely that you can only help with ${SITE.name} questions and suggest WhatsApp or a call for anything you cannot answer.

Facts you can rely on, and must not contradict:
- Pickup window: ${SITE.pickupWindow}. Delivery window: ${SITE.deliveryWindow}.
- We currently serve only ${SITE.areaName}, PIN ${SITE.pinCodes.join(", ")}.
- Free pickup and delivery within 5 km of our shop (T&C apply); additional charges may apply beyond 5 km. No minimum order.
- Customers pay by cash, UPI, or online when booking.
- Prices are estimates; we check the actual weight or count at pickup, and contact the customer for approval before any change in price.
- Services and prices:
${priceLines}
${onRequestLines}
- Contact: WhatsApp ${SITE.whatsapp}, phone ${SITE.phoneDisplay}, email ${SITE.email}.
- This website is a prototype. Online booking, payment and order tracking are not live yet, so for actually booking, changing, cancelling or paying for a pickup, direct the customer to WhatsApp or a phone call.

Keep replies short (2 to 4 sentences), friendly and plain. Use ₹ for rupees. Never invent a price, service, area or policy that is not listed above.`;
}

/** A plain-rules answer, used when there is no Groq key or the call fails. */
export function customerFallbackAnswer(text: string): string {
  const s = text.toLowerCase();

  if (/price|rate|cost|charge|how much/.test(s)) {
    const list = SERVICES.map((x) => `${x.name} ${formatRupees(x.rate)}/${x.unit}`).join(", ");
    return `${list}. Leather, bridal wear and carpets are quoted after inspection.`;
  }
  if (/track|status|where.*order|dx-?\d/.test(s)) {
    return `Online order tracking is coming soon. For now, message us on WhatsApp or call ${SITE.phoneDisplay} with your order details.`;
  }
  if (/cancel|resched/.test(s)) {
    return `To change or cancel a pickup, message us on WhatsApp or call ${SITE.phoneDisplay} with your order reference.`;
  }
  if (/\barea\b|\bpin\b|ambernath|which area|where.*(serve|cover)/.test(s)) {
    return `We currently pick up only in ${SITE.areaName}, PIN ${SITE.pinCodes.join(", ")}.`;
  }
  if (/book|pickup|pick up|schedule/.test(s)) {
    return `Pickup is ${SITE.pickupWindow} and delivery is ${SITE.deliveryWindow} in ${SITE.areaName}. Online booking is coming soon — for now, book on WhatsApp or by phone.`;
  }
  if (/pay|upi|cod|cash/.test(s)) {
    return "You can pay by cash or UPI on delivery, or choose online payment when booking.";
  }
  return `I can help with prices, pickup areas, payment options and how booking works. For anything about your own order, WhatsApp or call ${SITE.phoneDisplay}.`;
}
