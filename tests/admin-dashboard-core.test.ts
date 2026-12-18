import { describe, expect, it } from "vitest";
import type { AdminOrder } from "@/lib/admin-orders-core";
import type { PaymentOrder } from "@/lib/admin-payments";
import { collectedByDay, computeKpis, nextUp, recentOrderRows, todaysRoute, workshopStages } from "@/lib/admin-dashboard-core";

const today = "2026-12-18";
const makeOrder = (reference: string, status = "booked", pickupDate = today, pickupWindow = "10 AM – 12 PM"): AdminOrder => ({
  reference, status, statusLabel: status, pickupDate, pickupWindow, subtotal: 0, deliveryFee: 0, total: 100,
  createdAt: "2026-12-18T04:30:00.000Z",
  customer: { name: "Test customer", phone: "", address: "", pin: "", note: "" },
  lines: [{ name: "Wash & Fold", qty: 1, unit: "kg", total: 100 }],
});
const payment = (reference: string, total: number, entries: { amount: number; createdAt: string | null }[]): PaymentOrder => {
  const paid = entries.reduce((sum, entry) => sum + entry.amount, 0);
  return { reference, customerName: "Test", phone: "", total, paid, due: Math.max(0, total - paid),
    status: paid === 0 ? "unpaid" : paid >= total ? "paid" : "partial",
    payments: entries.map((entry, i) => ({ id: String(i), amount: entry.amount, method: "cod", note: "", recordedBy: "Admin", createdAt: entry.createdAt })),
    overrides: [] };
};

describe("admin dashboard calculations", () => {
  it("calculates today's collected payments in IST and outstanding balances", () => {
    const payments = [payment("a", 500, [{ amount: 200, createdAt: "2026-12-18T04:30:00.000Z" }]), payment("b", 300, [])];
    const result = computeKpis([], payments, today);
    expect(result.collectedToday).toBe(200);
    expect(result.paymentsDue).toBe(600);
    expect(result.ordersWithBalance).toBe(2);
  });
  it("counts open work by stage and only unfinished pickups due today", () => {
    const orders = [makeOrder("a", "booked"), makeOrder("b", "scheduled"), makeOrder("c", "picked"), makeOrder("d", "ready"), makeOrder("e", "delivered")];
    const result = computeKpis(orders, [], today);
    expect(result.openOrders).toBe(4);
    expect(result.pickupsLeftToday).toBe(2);
  });
  it("buckets seven days of payments by IST date", () => {
    const result = collectedByDay([payment("a", 500, [{ amount: 250, createdAt: "2026-12-18T04:30:00.000Z" }])], today);
    expect(result.days).toHaveLength(7);
    expect(result.days[6].date).toBe(today);
    expect(result.days[6].amount).toBe(250);
  });
  it("selects the earliest future pickup and counts awaiting confirmations", () => {
    const orders = [makeOrder("late", "scheduled", today, "4 PM – 6 PM"), makeOrder("early", "scheduled", today, "9 AM – 11 AM"), makeOrder("awaiting", "booked", "2026-12-19")];
    expect(nextUp(orders, today)?.pickup?.reference).toBe("early");
    expect(nextUp(orders, today)?.awaitingConfirmation).toBe(1);
  });
  it("only includes uncollected pickups in today's route, sorted by time", () => {
    const orders = [makeOrder("later", "scheduled", today, "4 PM – 6 PM"), makeOrder("earlier", "booked", today, "9 AM – 11 AM"), makeOrder("already-picked", "picked")];
    expect(todaysRoute(orders, today).map((order) => order.reference)).toEqual(["earlier", "later"]);
  });
  it("shows pipeline stages and most recent order rows", () => {
    const older = makeOrder("a", "ready");
    const newer = { ...makeOrder("b", "booked"), createdAt: "2026-12-19T04:30:00.000Z" };
    expect(workshopStages([older, newer], today).map((stage) => stage.id)).toHaveLength(6);
    expect(recentOrderRows([older, newer], 1)[0].reference).toBe("b");
  });
});
