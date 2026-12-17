import { SERVICES, type Service } from "./services";
import { SITE } from "./site";

/** Chosen quantity per service id. */
export type Cart = Record<string, number>;

export const formatRupees = (amount: number) =>
  "₹" + amount.toLocaleString("en-IN", { maximumFractionDigits: 2 });

export function buildQuote(cart: Cart, deliveryFee: number = SITE.deliveryFee, services: readonly Service[] = SERVICES) {
  const lines = services.filter((s) => (cart[s.id] ?? 0) > 0).map((s) => ({
    id: s.id,
    name: s.name,
    unit: s.unit,
    rate: s.rate,
    qty: cart[s.id],
    total: Math.round(s.rate * cart[s.id] * 100) / 100,
  }));
  const subtotal = Math.round(lines.reduce((sum, line) => sum + line.total, 0) * 100) / 100;
  return { lines, subtotal, deliveryFee, total: subtotal + (lines.length ? deliveryFee : 0) };
}
