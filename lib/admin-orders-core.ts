/**
 * Pure order rules for the admin dashboard. No Firebase imports, so these are unit-tested.
 * Booking documents come from the "bookings" collection (see lib/bookings-schema.ts).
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

/** Calculates remaining booking due using integer paise to avoid floating-point payment errors. */
export function calculateAmountDue(total: unknown, paidAmounts: readonly unknown[]): number {
  const paise = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.round(value * 100)
    : 0;
  const totalPaise = paise(total);
  const paidPaise = paidAmounts.reduce<number>((sum, amount) => sum + paise(amount), 0);
  return Math.max(0, totalPaise - paidPaise) / 100;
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

/** Stage ids in pipeline order, taken from TRACK_STEPS so the customer and admin views always agree. */
export const PIPELINE: readonly string[] = TRACK_STEPS.map((s) => s.id);

/** The one stage an order can move to next, or null at the end (or for an unknown stage). */
export function nextStatus(current: string): string | null {
  const i = PIPELINE.indexOf(current);
  if (i < 0 || i === PIPELINE.length - 1) return null;
  return PIPELINE[i + 1];
}

export type StatusDecision =
  | { kind: "apply" }
  | { kind: "conflict"; current: string }
  | { kind: "invalid" };

/**
 * Decides whether a stored order may move from `from` to `to`. Only one step forward is
 * allowed, and `from` must match what is stored right now, so two admins cannot both
 * move the same order or skip a stage. Pure, so it is unit-tested and reused in the transaction.
 */
export function decideStatusChange(stored: unknown, from: string, to: string): StatusDecision {
  if (nextStatus(from) !== to) return { kind: "invalid" };
  const current = typeof stored === "string" ? stored : "unknown";
  if (current !== from) return { kind: "conflict", current };
  return { kind: "apply" };
}

export type DailyPoint = { date: string; orders: number; revenue: number };
export type LineTotal = { name: string; unit: string; qty: number; revenue: number };

export type Analytics = {
  orders: number;
  revenue: number;
  averageOrder: number;
  /** Revenue and orders per day, oldest first, ending on `today`, zero days included. */
  daily: DailyPoint[];
  /** Revenue and quantity per service line, largest revenue first. */
  byService: LineTotal[];
  /** Order count per stage, in pipeline order. */
  byStage: { stage: string; orders: number }[];
};

/** Calendar day of an instant in Ambernath's time zone, as YYYY-MM-DD. */
export function istDay(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(iso));
}

/** Adds `days` to a YYYY-MM-DD string, in calendar arithmetic (no time zone drift). */
export function addDays(day: string, days: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/**
 * Totals for the analytics page. Days are counted by when the booking was made (IST), and the
 * window covers the last `days` days including `today`. Orders without a creation time are
 * counted in totals but not in the daily chart.
 */
export function analyzeOrders(orders: AdminOrder[], today: string, days = 14): Analytics {
  const start = addDays(today, -(days - 1));
  const daily: DailyPoint[] = [];
  for (let i = 0; i < days; i++) daily.push({ date: addDays(start, i), orders: 0, revenue: 0 });
  const dailyIndex = new Map(daily.map((p, i) => [p.date, i]));

  const lines = new Map<string, LineTotal>();
  const stages = new Map<string, number>(PIPELINE.map((s) => [s, 0]));
  let revenue = 0;

  for (const o of orders) {
    revenue += o.total;
    if (o.createdAt) {
      const idx = dailyIndex.get(istDay(o.createdAt));
      if (idx !== undefined) {
        daily[idx].orders += 1;
        daily[idx].revenue += o.total;
      }
    }
    if (stages.has(o.status)) stages.set(o.status, (stages.get(o.status) ?? 0) + 1);
    for (const l of o.lines) {
      const key = `${l.name}|${l.unit}`;
      const cur = lines.get(key) ?? { name: l.name, unit: l.unit, qty: 0, revenue: 0 };
      cur.qty += l.qty;
      cur.revenue += l.total;
      lines.set(key, cur);
    }
  }

  return {
    orders: orders.length,
    revenue,
    averageOrder: orders.length ? Math.round(revenue / orders.length) : 0,
    daily,
    byService: [...lines.values()].sort((a, b) => b.revenue - a.revenue),
    byStage: PIPELINE.map((stage) => ({ stage, orders: stages.get(stage) ?? 0 })),
  };
}

export type PickupGroups = {
  /** booked or scheduled: the driver still needs to collect these. Earliest pickup first. */
  toCollect: AdminOrder[];
  /** picked or cleaning: with us. */
  inProcess: AdminOrder[];
  /** ready: can go out for delivery. */
  toDeliver: AdminOrder[];
  /** delivered: done. Counted only, to keep the page short. */
  deliveredCount: number;
};

/** Splits orders into the pickup and delivery work queues. Unknown stages are left out here. */
/**
 * Start of a pickup window in minutes after midnight, read from labels like "10 AM – 12 PM" or
 * "4:30 PM-6 PM". Returns null when no start time can be read, so the caller can fall back.
 */
export function windowStartMinutes(label: string): number | null {
  const start = /(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i.exec(label);
  if (!start) return null;
  // "9-11 AM" puts the meridiem once, after the end time; it applies to the start time too.
  const meridiem = start[3] ?? /(AM|PM)(?![a-z])/i.exec(label)?.[1];
  if (!meridiem) return null;
  let hour = Number(start[1]) % 12;
  if (meridiem.toUpperCase() === "PM") hour += 12;
  return hour * 60 + Number(start[2] ?? 0);
}

export function groupForPickups(orders: AdminOrder[]): PickupGroups {
  const byPickup = (a: AdminOrder, b: AdminOrder) => {
    const day = a.pickupDate.localeCompare(b.pickupDate);
    if (day !== 0) return day;
    const sa = windowStartMinutes(a.pickupWindow);
    const sb = windowStartMinutes(b.pickupWindow);
    if (sa !== null && sb !== null && sa !== sb) return sa - sb;
    if ((sa === null) !== (sb === null)) return sa === null ? 1 : -1;
    return a.pickupWindow.localeCompare(b.pickupWindow);
  };
  const pick = (ids: string[]) => orders.filter((o) => ids.includes(o.status)).sort(byPickup);
  return {
    toCollect: pick(["booked", "scheduled"]),
    inProcess: pick(["picked", "cleaning"]),
    toDeliver: pick(["ready"]),
    deliveredCount: orders.filter((o) => o.status === "delivered").length,
  };
}

/** The instant at which an IST calendar day starts (IST is UTC+05:30, with no daylight saving). */
export function istDayStartIso(day: string): string {
  return `${addDays(day, -1)}T18:30:00.000Z`;
}

/** The first calendar day of a trailing window of `days` days ending on `today`. */
export function windowStartDay(today: string, days: number): string {
  return addDays(today, -(days - 1));
}

/** Upper bound on bookings read for analytics. Totals above this are flagged as incomplete. */
export const ANALYTICS_ROW_LIMIT = 2000;

/** Booking references look like DX-261215-K7M2 (see firestore.rules). */
const REFERENCE_PATTERN = /^DX-\d{6}-(?:[A-Z2-9]{4}|[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{10})$/;

/** Longest search text accepted. Longer input is cut, never rejected with an error. */
export const MAX_ORDER_QUERY_LENGTH = 100;

export type OrderQuery =
  | { kind: "empty" }
  | { kind: "reference"; reference: string }
  | { kind: "phone"; phone: string }
  | { kind: "text"; text: string; digits: string };

/**
 * Reads what the admin typed in the orders search box.
 * - A full booking reference (any case) is an exact reference lookup.
 * - Phone-like input with 10 or more digits is an exact phone lookup, using the last 10 digits,
 *   which is how bookings store the number.
 * - Anything else is a text search: case-insensitive name match, plus digits matched inside the stored phone.
 */
export function parseOrderQuery(raw: string): OrderQuery {
  const q = raw.trim().slice(0, MAX_ORDER_QUERY_LENGTH).trim();
  if (!q) return { kind: "empty" };
  const upper = q.toUpperCase();
  if (REFERENCE_PATTERN.test(upper)) return { kind: "reference", reference: upper };
  const digits = q.replace(/\D/g, "");
  const phoneLike = /^\+?[\d\s()-]+$/.test(q);
  if (phoneLike && digits.length >= 10) return { kind: "phone", phone: digits.slice(-10) };
  return { kind: "text", text: q.toLowerCase(), digits };
}

/** Whether a loaded order matches a text query. Reference and phone queries are answered by the database. */
export function matchesOrderText(order: AdminOrder, query: { text: string; digits: string }): boolean {
  if (query.text && order.customer.name.toLowerCase().includes(query.text)) return true;
  return query.digits.length > 0 && order.customer.phone.includes(query.digits);
}
