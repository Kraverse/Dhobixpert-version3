import { describe, expect, it } from "vitest";
import { validateBookingInput } from "@/lib/booking-core";
import { defaultServiceCatalog } from "@/lib/service-catalog-core";
import { upcomingPickupDays } from "@/lib/schedule";

const now = new Date("2026-12-16T12:00:00.000Z");
const pickupDate = upcomingPickupDays(now)[0].iso;
const validInput = (over: Record<string, unknown> = {}) => ({
  cart: { "wash-fold": 1.5 }, pickupDate,
  customer: { name: "Asha Rao", phone: "9876543210", address: "Flat 4, ABC Road", pin: "421501", note: "" },
  ...over,
});

describe("server-side booking validation and quote", () => {
  it("calculates the quote from server catalogue rates", () => {
    const services = defaultServiceCatalog().map((service) => service.id === "wash-fold" ? { ...service, rate: 90 } : service);
    const result = validateBookingInput(validInput(), services, now);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.quote.lines).toMatchObject([{ id: "wash-fold", rate: 90, qty: 1.5, total: 135 }]);
  });
  it("rejects customer-supplied prices and unexpected fields", () => {
    expect(validateBookingInput(validInput({ total: 0 }), defaultServiceCatalog(), now)).toMatchObject({ ok: false, reason: "invalid-input" });
    expect(validateBookingInput(validInput({ rate: 1 }), defaultServiceCatalog(), now)).toMatchObject({ ok: false, reason: "invalid-input" });
  });
  it("accepts a custom service from the server catalogue and prices it server-side", () => {
    const services = [...defaultServiceCatalog(), {
      id: "sofa-cleaning", name: "Sofa Cleaning", rate: 499, unit: "piece" as const,
      note: "Deep sofa cleaning", examples: "Sofas", photo: "", glyph: "", enabled: true,
    }];
    const result = validateBookingInput(validInput({ cart: { "sofa-cleaning": 2 } }), services, now);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.quote.lines).toMatchObject([
      { id: "sofa-cleaning", name: "Sofa Cleaning", rate: 499, qty: 2, total: 998 },
    ]);
  });
  it("rejects an archived or disabled custom service", () => {
    const services = [...defaultServiceCatalog(), {
      id: "sofa-cleaning", name: "Sofa Cleaning", rate: 499, unit: "piece" as const,
      note: "Deep sofa cleaning", examples: "Sofas", photo: "", glyph: "", enabled: false, archived: true,
    }];
    expect(validateBookingInput(validInput({ cart: { "sofa-cleaning": 1 } }), services, now))
      .toMatchObject({ ok: false, reason: "invalid-service" });
  });
  it("rejects unknown and disabled services", () => {
    expect(validateBookingInput(validInput({ cart: { forged: 1 } }), defaultServiceCatalog(), now)).toMatchObject({ ok: false, reason: "invalid-service" });
    const disabled = defaultServiceCatalog().map((service) => service.id === "wash-fold" ? { ...service, enabled: false } : service);
    expect(validateBookingInput(validInput(), disabled, now)).toMatchObject({ ok: false, reason: "invalid-service" });
  });
  it("rejects zero, negative, over-limit and invalid unit quantities", () => {
    for (const qty of [0, -1, 101, Number.NaN]) expect(validateBookingInput(validInput({ cart: { "wash-fold": qty } }), defaultServiceCatalog(), now).ok).toBe(false);
    expect(validateBookingInput(validInput({ cart: { "dry-clean": 1.5 } }), defaultServiceCatalog(), now)).toMatchObject({ ok: false, reason: "invalid-quantity" });
  });
  it("rejects empty carts and unknown cart keys", () => {
    expect(validateBookingInput(validInput({ cart: {} }), defaultServiceCatalog(), now)).toMatchObject({ ok: false, reason: "invalid-cart" });
    expect(validateBookingInput(validInput({ cart: { "wash-fold": 1, forged: 2 } }), defaultServiceCatalog(), now)).toMatchObject({ ok: false, reason: "invalid-service" });
  });
  it("accepts only currently offered pickup dates", () => {
    expect(validateBookingInput(validInput({ pickupDate: "2026-12-31" }), defaultServiceCatalog(), now)).toMatchObject({ ok: false, reason: "invalid-pickup-date" });
  });
  it("normalizes +91 mobile numbers and rejects invalid customer details", () => {
    const result = validateBookingInput(validInput({ customer: { name: "Asha Rao", phone: "+91 98765 43210", address: "Flat 4, ABC Road", pin: "421501", note: "" } }), defaultServiceCatalog(), now);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.customer.phone).toBe("9876543210");
    expect(validateBookingInput(validInput({ customer: { name: "A", phone: "123", address: "x", pin: "000000", note: "" } }), defaultServiceCatalog(), now)).toMatchObject({ ok: false, reason: "invalid-customer" });
  });
});
