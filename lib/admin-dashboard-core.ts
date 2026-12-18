/**
 * Pure calculations for the admin dashboard. No Firebase imports, so these are unit-tested.
 */
import {
  addDays, groupForPickups, istDay, summarizeOrders, windowStartDay,
  windowStartMinutes, PIPELINE, type AdminOrder,
} from "./admin-orders-core";
import type { PaymentOrder } from "./admin-payments";
import { TRACK_STEPS } from "./tracking";

const OPEN_STAGES = ["booked", "scheduled", "picked", "cleaning", "ready"] as const;
const TO_PICK_UP = ["booked", "scheduled"] as const;
const IN_WORKSHOP = ["picked", "cleaning"] as const;

const weekdayLabel = (day: string) => new Intl.DateTimeFormat("en-IN", {
  weekday: "short", timeZone: "Asia/Kolkata",
}).format(new Date(day + "T12:00:00+05:30"));

export type DashboardKpis = {
  collectedToday: number; paymentsRecordedToday: number; paymentsDue: number;
  ordersWithBalance: number; openOrders: number; inWorkshop: number;
  readyOrders: number; toPickUp: number; pickupsLeftToday: number;
};

function datedPayments(payments: PaymentOrder[]) {
  const out: { day: string; amount: number }[] = [];
  for (const order of payments) for (const entry of order.payments) {
    if (entry.createdAt) out.push({ day: istDay(entry.createdAt), amount: entry.amount });
  }
  return out;
}

export function computeKpis(orders: AdminOrder[], payments: PaymentOrder[], today: string): DashboardKpis {
  const todays = datedPayments(payments).filter((p) => p.day === today);
  const withBalance = payments.filter((p) => p.due > 0);
  const countOf = (ids: readonly string[]) => orders.filter((o) => ids.includes(o.status)).length;
  return {
    collectedToday: todays.reduce((sum, p) => sum + p.amount, 0),
    paymentsRecordedToday: todays.length,
    paymentsDue: withBalance.reduce((sum, p) => sum + p.due, 0),
    ordersWithBalance: withBalance.length,
    openOrders: countOf(OPEN_STAGES),
    inWorkshop: countOf(IN_WORKSHOP),
    readyOrders: countOf(["ready"]),
    toPickUp: countOf(TO_PICK_UP),
    pickupsLeftToday: orders.filter((o) => o.pickupDate === today && (TO_PICK_UP as readonly string[]).includes(o.status)).length,
  };
}

export type RevenueDay = { date: string; label: string; amount: number; isToday: boolean };
export function collectedByDay(payments: PaymentOrder[], today: string, days = 7) {
  const start = windowStartDay(today, days);
  const totals = new Map<string, number>();
  for (const p of datedPayments(payments)) if (p.day >= start && p.day <= today) totals.set(p.day, (totals.get(p.day) ?? 0) + p.amount);
  const series: RevenueDay[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(start, i);
    series.push({ date, label: weekdayLabel(date), amount: totals.get(date) ?? 0, isToday: date === today });
  }
  const total = series.reduce((sum, d) => sum + d.amount, 0);
  const max = Math.max(0, ...series.map((d) => d.amount));
  return { days: series, total, max };
}

export function nextPickup(orders: AdminOrder[], today: string): AdminOrder | null {
  return groupForPickups(orders).toCollect.find((o) => o.pickupDate >= today) ?? null;
}
export type NextUp = { pickup: AdminOrder | null; awaitingConfirmation: number };
export function nextUp(orders: AdminOrder[], today: string): NextUp | null {
  const pickup = nextPickup(orders, today);
  const awaitingConfirmation = orders.filter((o) => o.status === "booked").length;
  if (!pickup && awaitingConfirmation === 0) return null;
  return { pickup, awaitingConfirmation };
}

export function todaysRoute(orders: AdminOrder[], today: string): AdminOrder[] {
  return orders.filter((o) => o.pickupDate === today && (TO_PICK_UP as readonly string[]).includes(o.status))
    .sort((a, b) => {
      const sa = windowStartMinutes(a.pickupWindow), sb = windowStartMinutes(b.pickupWindow);
      if (sa !== null && sb !== null && sa !== sb) return sa - sb;
      if ((sa === null) !== (sb === null)) return sa === null ? 1 : -1;
      return a.reference.localeCompare(b.reference);
    });
}

export type StageCount = { id: string; label: string; count: number };
export function workshopStages(orders: AdminOrder[], _today: string): StageCount[] {
  const byStatus = summarizeOrders(orders, _today).byStatus;
  return PIPELINE.map((id) => ({ id, label: TRACK_STEPS.find((s) => s.id === id)?.label ?? id, count: byStatus[id] ?? 0 }));
}

export type RecentOrderRow = {
  reference: string; customer: string; service: string; moreServices: number;
  total: number; statusId: string; statusLabel: string; createdAt: string | null;
};
export function recentOrderRows(orders: AdminOrder[], limit = 5): RecentOrderRow[] {
  return [...orders].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
    .slice(0, limit).map((o) => ({
      reference: o.reference, customer: o.customer.name, service: o.lines[0]?.name ?? "—",
      moreServices: Math.max(0, o.lines.length - 1), total: o.total,
      statusId: o.status, statusLabel: o.statusLabel, createdAt: o.createdAt,
    }));
}
