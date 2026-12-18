import { buildQuote, type Cart } from "./pricing";
import { normaliseMobile } from "./details";
import { SITE } from "./site";
import { upcomingPickupDays } from "./schedule";
import { clampQuantity, SERVICES } from "./services";
import type { ManagedService } from "./service-catalog-core";

export type ValidatedBooking = {
  cart: Cart;
  pickupDate: string;
  customer: { name: string; phone: string; address: string; pin: string; note: string };
  quote: ReturnType<typeof buildQuote>;
};

export type BookingValidation =
  | { ok: true; value: ValidatedBooking }
  | { ok: false; reason: "invalid-input" | "invalid-cart" | "invalid-service" | "invalid-quantity" | "invalid-customer" | "invalid-pickup-date" | "empty-booking" };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function hasOnlyKeys(value: Record<string, unknown>, allowed: string[]) {
  return Object.keys(value).every((key) => allowed.includes(key));
}

/** Validates untrusted browser input and builds the quote only from enabled server catalogue rates. */
export function validateBookingInput(raw: unknown, services: readonly ManagedService[], now: Date = new Date()): BookingValidation {
  if (!isRecord(raw) || !hasOnlyKeys(raw, ["cart", "pickupDate", "customer", "displayedTotal", "confirmTotal"])) {
    return { ok: false, reason: "invalid-input" };
  }
  for (const key of ["displayedTotal", "confirmTotal"]) {
    const value = raw[key];
    if (value !== undefined && (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100000)) {
      return { ok: false, reason: "invalid-input" };
    }
  }
  if (!isRecord(raw.cart) || Object.keys(raw.cart).length < 1 || Object.keys(raw.cart).length > 20) {
    return { ok: false, reason: "invalid-cart" };
  }

  const serviceById = new Map(services.map((service) => [service.id, service]));
  const cart: Cart = {};
  for (const [id, rawQuantity] of Object.entries(raw.cart)) {
    const service = serviceById.get(id);
    if (!service || !SERVICES.some((item) => item.id === id) || !service.enabled) {
      return { ok: false, reason: "invalid-service" };
    }
    if (typeof rawQuantity !== "number" || !Number.isFinite(rawQuantity) || rawQuantity <= 0
      || clampQuantity(service.unit, rawQuantity) !== rawQuantity) {
      return { ok: false, reason: "invalid-quantity" };
    }
    cart[id] = rawQuantity;
  }

  if (typeof raw.pickupDate !== "string" || !/^20\\d{2}-\\d{2}-\\d{2}$/.test(raw.pickupDate)
    || !upcomingPickupDays(now).some((day) => day.iso === raw.pickupDate)) {
    return { ok: false, reason: "invalid-pickup-date" };
  }

  if (!isRecord(raw.customer) || !hasOnlyKeys(raw.customer, ["name", "phone", "address", "pin", "note"])) {
    return { ok: false, reason: "invalid-customer" };
  }
  const { name, phone, address, pin, note } = raw.customer;
  if ([name, phone, address, pin, note].some((value) => typeof value !== "string")) {
    return { ok: false, reason: "invalid-customer" };
  }
  const cleanName = (name as string).trim();
  const cleanPhone = normaliseMobile(phone as string);
  const cleanAddress = (address as string).trim();
  const cleanPin = (pin as string).trim();
  const cleanNote = (note as string).trim();
  if (cleanName.length < 2 || cleanName.length > 80 || !/^[6-9]\\d{9}$/.test(cleanPhone)
    || cleanAddress.length < 10 || cleanAddress.length > 300
    || !SITE.pinCodes.includes(cleanPin) || cleanNote.length > 300) {
    return { ok: false, reason: "invalid-customer" };
  }

  const quote = buildQuote(cart, SITE.deliveryFee, services.filter((service) => service.enabled));
  if (quote.lines.length === 0 || quote.lines.length > 20 || !Number.isFinite(quote.total) || quote.total <= 0) {
    return { ok: false, reason: "empty-booking" };
  }
  return {
    ok: true,
    value: {
      cart,
      pickupDate: raw.pickupDate,
      customer: { name: cleanName, phone: cleanPhone, address: cleanAddress, pin: cleanPin, note: cleanNote },
      quote,
    },
  };
}
