/**
 * Pure order rules for the admin dashboard. No Firebase imports, so these are unit-tested.
 * Booking documents come from the "bookings" collection (see lib/bookings-db.ts).
 */
import { TRACK_STEPS } from "./tracking";

export type AdminOrder = {
  reference: string;
  /** One of TRACK_STEPS ids, or "unknown" for a document this code does not recognise. */
  status: string;
  statusLabel: string;
  pickupDate: string;
  pickupWindow: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  createdAt: string | null;
  customer: { name: string; phone: string; address: string; pin: string; note: string };
  lines: { name: string; qty: number; unit: string; total: number }[];
};

const str = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

/** Maps one raw Firestore booking into the admin shape. Tolerates missing or odd fields. */
export function toAdminOrder(reference: string, data: Record<string, unknown>, createdAt: Date | null): AdminOrder {
  const known = TRACK_STEPS.find((s) => s.id === data.status);
  const customer = (data.customer ?? {}) as Record<string, unknown>;
  const lines = Array.isArray(data.lines) ? data.lines : [];
  return {
    reference,
    status: known ? known.id : "unknown",
    statusLabel: known ? known.label : "Unknown status",
    pickupDate: str(data.pickupDate),
    pickupWindow: str(data.pickupWindow),
    subtotal: num(data.subtotal),
    deliveryFee: num(data.deliveryFee),
    total: num(data.total),
    createdAt: createdAt ? createdAt.toISOString() : null,
    customer: {
      name: str(customer.name),
      phone: str(customer.phone),
      address: str(customer.address),
      pin: str(customer.pin),
      note: str(customer.note),
    },
    lines: lines.map((l) => {
      const line = (l ?? {}) as Record<string, unknown>;
      return { name: str(line.name), qty: num(line.qty), unit: str(line.unit), total: num(line.total) };
    }),
  };
}

export type OrderSummary = {
  count: number;
  revenue: number;
  pickupsToday: number;
  byStatus: Record<string, number>;
};

/** Totals for the dashboard cards. `today` is YYYY-MM-DD in the business's local time. */
export function summarizeOrders(orders: AdminOrder[], today: string): OrderSummary {
  const byStatus: Record<string, number> = {};
  for (const step of TRACK_STEPS) byStatus[step.id] = 0;
  byStatus.unknown = 0;
  let revenue = 0;
  let pickupsToday = 0;
  for (const o of orders) {
    byStatus[o.status] = (byStatus[o.status] ?? 0) + 1;
    revenue += o.total;
    if (o.pickupDate === today) pickupsToday += 1;
  }
  return { count: orders.length, revenue, pickupsToday, byStatus };
}
