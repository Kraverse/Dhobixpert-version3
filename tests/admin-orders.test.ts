import { describe, expect, it, vi } from "vitest";
import { summarizeOrders, toAdminOrder, type AdminOrder } from "@/lib/admin-orders-core";

const raw = {
  status: "picked",
  pickupDate: "2026-12-15",
  pickupWindow: "10 AM – 12 PM",
  subtotal: 255,
  deliveryFee: 0,
  total: 255,
  customer: { name: "Asha", phone: "9876543210", address: "Flat 4, Ambernath East", pin: "421501", note: "" },
  lines: [{ name: "Wash & Fold", qty: 3, unit: "kg", total: 255 }],
};

describe("toAdminOrder", () => {
  it("maps a stored booking into the admin shape", () => {
    const created = new Date("2026-12-15T04:00:00Z");
    const o = toAdminOrder("DX-261215-K7M2", raw, created);
    expect(o).toMatchObject({
      reference: "DX-261215-K7M2",
      status: "picked",
      statusLabel: "Picked up",
      total: 255,
      createdAt: "2026-12-15T04:00:00.000Z",
    });
    expect(o.customer.phone).toBe("9876543210");
    expect(o.lines).toEqual([{ name: "Wash & Fold", qty: 3, unit: "kg", total: 255 }]);
  });

  it("marks an unknown status instead of guessing", () => {
    const o = toAdminOrder("DX-261215-K7M2", { ...raw, status: "refunded" }, null);
    expect(o.status).toBe("unknown");
    expect(o.statusLabel).toBe("Unknown status");
    expect(o.createdAt).toBeNull();
  });

  it("tolerates missing or malformed fields without throwing", () => {
    const o = toAdminOrder("DX-261215-K7M2", { total: "abc", lines: "nope", customer: null }, null);
    expect(o.total).toBe(0);
    expect(o.lines).toEqual([]);
    expect(o.customer.name).toBe("");
    expect(o.status).toBe("unknown");
  });
});

describe("summarizeOrders", () => {
  const orders: AdminOrder[] = [
    toAdminOrder("A", raw, null),
    toAdminOrder("B", { ...raw, status: "booked", pickupDate: "2026-12-16", total: 100 }, null),
    toAdminOrder("C", { ...raw, status: "delivered", total: 50 }, null),
    toAdminOrder("D", { ...raw, status: "weird" }, null),
  ];

  it("counts orders, revenue and today's pickups", () => {
    const s = summarizeOrders(orders, "2026-12-15");
    expect(s.count).toBe(4);
    expect(s.revenue).toBe(255 + 100 + 50 + 255);
    expect(s.pickupsToday).toBe(3);
  });

  it("groups orders by status, with every stage present", () => {
    const s = summarizeOrders(orders, "2026-12-15");
    expect(s.byStatus).toMatchObject({ booked: 1, scheduled: 0, picked: 1, delivered: 1, unknown: 1 });
  });

  it("returns zeros for no orders", () => {
    const s = summarizeOrders([], "2026-12-15");
    expect(s.count).toBe(0);
    expect(s.revenue).toBe(0);
  });
});

describe("GET /api/admin/orders guard", () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");

  it("refuses a request with no session before reading any data", async () => {
    const { GET } = await import("@/app/api/admin/orders/route");
    const r = await GET(new Request("https://dhobixpert.example/api/admin/orders"));
    expect(r.status).toBe(401);
    expect(await r.text()).not.toContain("kind");
  });
});
