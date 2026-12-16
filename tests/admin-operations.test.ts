import { describe, expect, it } from "vitest";
import {
  analyzeOrders,
  addDays,
  decideStatusChange,
  groupForPickups,
  nextStatus,
  windowStartMinutes,
  istDay,
  istDayStartIso,
  windowStartDay,
  PIPELINE,
  type AdminOrder,
} from "@/lib/admin-orders-core";
import {
  clampPageSize,
  DEFAULT_PAGE_SIZE,
  isValidCursor,
  MAX_PAGE_SIZE,
  matchesCustomerQuery,
  takePage,
  toAdminCustomer,
  type AdminCustomer,
} from "@/lib/admin-customers-core";

const order = (over: Partial<AdminOrder> = {}): AdminOrder => ({
  reference: "DX-261215-K7M2",
  status: "booked",
  statusLabel: "Booked",
  pickupDate: "2026-12-17",
  pickupWindow: "9-11 AM",
  subtotal: 100,
  deliveryFee: 0,
  total: 100,
  createdAt: "2026-12-16T06:00:00.000Z",
  customer: { name: "Asha", phone: "9876543210", address: "Flat 4", pin: "421501", note: "" },
  lines: [{ name: "Wash & Fold", qty: 1, unit: "kg", total: 100 }],
  ...over,
});

describe("pipeline and status transitions", () => {
  it("follows the customer-facing stage order", () => {
    expect(PIPELINE).toEqual(["booked", "scheduled", "picked", "cleaning", "ready", "delivered"]);
  });

  it("moves exactly one stage forward and stops at delivered", () => {
    expect(nextStatus("booked")).toBe("scheduled");
    expect(nextStatus("ready")).toBe("delivered");
    expect(nextStatus("delivered")).toBeNull();
  });

  it("offers no next stage for an unknown status", () => {
    expect(nextStatus("unknown")).toBeNull();
    expect(nextStatus("")).toBeNull();
  });

  it("applies a valid one-step move when the stored stage matches", () => {
    expect(decideStatusChange("booked", "booked", "scheduled")).toEqual({ kind: "apply" });
  });

  it("refuses to skip a stage", () => {
    expect(decideStatusChange("booked", "booked", "picked")).toEqual({ kind: "invalid" });
  });

  it("refuses to move backwards or to the same stage", () => {
    expect(decideStatusChange("picked", "picked", "scheduled")).toEqual({ kind: "invalid" });
    expect(decideStatusChange("picked", "picked", "picked")).toEqual({ kind: "invalid" });
  });

  it("reports a conflict when another admin already moved the order", () => {
    expect(decideStatusChange("cleaning", "picked", "cleaning")).toEqual({ kind: "conflict", current: "cleaning" });
  });

  it("reports a conflict when the stored stage is missing or not a string", () => {
    expect(decideStatusChange(undefined, "booked", "scheduled")).toEqual({ kind: "conflict", current: "unknown" });
    expect(decideStatusChange(42, "booked", "scheduled")).toEqual({ kind: "conflict", current: "unknown" });
  });
});

describe("analyzeOrders", () => {
  const today = "2026-12-16";

  it("returns zeros for no orders, with a full empty window", () => {
    const a = analyzeOrders([], today, 14);
    expect(a.orders).toBe(0);
    expect(a.revenue).toBe(0);
    expect(a.averageOrder).toBe(0);
    expect(a.daily).toHaveLength(14);
    expect(a.daily.every((d) => d.orders === 0 && d.revenue === 0)).toBe(true);
    expect(a.daily[13].date).toBe(today);
    expect(a.daily[0].date).toBe("2026-12-03");
    expect(a.byService).toEqual([]);
  });

  it("totals revenue and rounds the average order", () => {
    const a = analyzeOrders([order({ total: 100 }), order({ total: 151 }), order({ total: 150 })], today);
    expect(a.orders).toBe(3);
    expect(a.revenue).toBe(401);
    expect(a.averageOrder).toBe(134);
  });

  it("buckets orders by booking day in IST, not UTC", () => {
    // 20:00 UTC on 15 Dec is 01:30 IST on 16 Dec, so it belongs to today.
    const a = analyzeOrders([order({ createdAt: "2026-12-15T20:00:00.000Z", total: 80 })], today);
    expect(a.daily[13]).toMatchObject({ date: today, orders: 1, revenue: 80 });
    expect(a.daily[12].orders).toBe(0);
  });

  it("leaves out orders outside the window but still counts them in totals", () => {
    const a = analyzeOrders([order({ createdAt: "2026-11-01T06:00:00.000Z", total: 200 })], today);
    expect(a.revenue).toBe(200);
    expect(a.daily.every((d) => d.orders === 0)).toBe(true);
  });

  it("does not put orders without a creation time in the daily chart", () => {
    const a = analyzeOrders([order({ createdAt: null, total: 60 })], today);
    expect(a.revenue).toBe(60);
    expect(a.daily.every((d) => d.orders === 0)).toBe(true);
  });

  it("sums services by name and unit, largest revenue first", () => {
    const a = analyzeOrders(
      [
        order({ lines: [{ name: "Iron", qty: 2, unit: "piece", total: 20 }] }),
        order({ lines: [{ name: "Wash & Fold", qty: 3, unit: "kg", total: 300 }, { name: "Iron", qty: 1, unit: "piece", total: 10 }] }),
      ],
      today,
    );
    expect(a.byService).toEqual([
      { name: "Wash & Fold", unit: "kg", qty: 3, revenue: 300 },
      { name: "Iron", unit: "piece", qty: 3, revenue: 30 },
    ]);
  });

  it("counts orders per stage in pipeline order, with unknown stages left out", () => {
    const a = analyzeOrders([order({ status: "ready" }), order({ status: "ready" }), order({ status: "unknown" })], today);
    expect(a.byStage.map((s) => s.stage)).toEqual(PIPELINE);
    expect(a.byStage.find((s) => s.stage === "ready")!.orders).toBe(2);
    expect(a.byStage.reduce((n, s) => n + s.orders, 0)).toBe(2);
  });
});

describe("addDays", () => {
  it("does calendar arithmetic across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2026-12-16", 0)).toBe("2026-12-16");
  });
});

describe("windowStartMinutes", () => {
  it("reads the start time from the booking window labels", () => {
    expect(windowStartMinutes("10 AM – 12 PM")).toBe(600);
    expect(windowStartMinutes("12 PM – 2 PM")).toBe(720);
    expect(windowStartMinutes("4:30 PM-6 PM")).toBe(990);
    expect(windowStartMinutes("12 AM – 1 AM")).toBe(0);
  });

  it("returns null for text with no readable start time", () => {
    expect(windowStartMinutes("Afternoon")).toBeNull();
    expect(windowStartMinutes("")).toBeNull();
  });
});

describe("groupForPickups", () => {
  it("splits orders into the pickup and delivery queues", () => {
    const g = groupForPickups([
      order({ reference: "A", status: "booked" }),
      order({ reference: "B", status: "scheduled" }),
      order({ reference: "C", status: "picked" }),
      order({ reference: "D", status: "cleaning" }),
      order({ reference: "E", status: "ready" }),
      order({ reference: "F", status: "delivered" }),
      order({ reference: "G", status: "unknown" }),
    ]);
    expect(g.toCollect.map((o) => o.reference)).toEqual(expect.arrayContaining(["A", "B"]));
    expect(g.toCollect).toHaveLength(2);
    expect(g.inProcess.map((o) => o.reference).sort()).toEqual(["C", "D"]);
    expect(g.toDeliver.map((o) => o.reference)).toEqual(["E"]);
    expect(g.deliveredCount).toBe(1);
  });

  it("orders the collection queue by pickup date, then window", () => {
    const g = groupForPickups([
      order({ reference: "late", pickupDate: "2026-12-18", pickupWindow: "9-11 AM" }),
      order({ reference: "early-pm", pickupDate: "2026-12-17", pickupWindow: "4-6 PM" }),
      order({ reference: "early-am", pickupDate: "2026-12-17", pickupWindow: "9-11 AM" }),
    ]);
    expect(g.toCollect.map((o) => o.reference)).toEqual(["early-am", "early-pm", "late"]);
  });

  it("keeps unreadable windows after timed ones on the same day", () => {
    const g = groupForPickups([
      order({ reference: "anytime", pickupDate: "2026-12-17", pickupWindow: "(flexible)" }),
      order({ reference: "timed", pickupDate: "2026-12-17", pickupWindow: "10 AM – 12 PM" }),
    ]);
    expect(g.toCollect.map((o) => o.reference)).toEqual(["timed", "anytime"]);
  });
});

describe("toAdminCustomer and search", () => {
  it("maps a stored profile and flags linked ones", () => {
    const c = toAdminCustomer("supa-1", {
      name: "Asha",
      email: "asha@example.com",
      phone: "9876543210",
      address: "Flat 4",
      pin: "421501",
      createdAt: new Date("2026-12-01T00:00:00Z"),
      lastLoginAt: { toDate: () => new Date("2026-12-10T00:00:00Z") },
      linkedFromProfileId: "firebase-old",
    });
    expect(c).toMatchObject({
      id: "supa-1",
      name: "Asha",
      email: "asha@example.com",
      linked: true,
      createdAt: "2026-12-01T00:00:00.000Z",
      lastLoginAt: "2026-12-10T00:00:00.000Z",
    });
  });

  it("tolerates missing or malformed fields without throwing", () => {
    const c = toAdminCustomer("x", { name: 5, createdAt: "not a date", phone: null });
    expect(c).toMatchObject({ name: "", email: "", phone: "", linked: false, createdAt: null, lastLoginAt: null });
  });

  const asha: AdminCustomer = toAdminCustomer("a", { name: "Asha Rao", email: "asha@example.com", phone: "9876543210", pin: "421501" });

  it("matches across name, email, phone and PIN, ignoring case and spaces at the ends", () => {
    expect(matchesCustomerQuery(asha, "  ASHA ")).toBe(true);
    expect(matchesCustomerQuery(asha, "example.com")).toBe(true);
    expect(matchesCustomerQuery(asha, "98765")).toBe(true);
    expect(matchesCustomerQuery(asha, "421501")).toBe(true);
  });

  it("returns everyone for an empty query and nobody for a miss", () => {
    expect(matchesCustomerQuery(asha, "")).toBe(true);
    expect(matchesCustomerQuery(asha, "zzz")).toBe(false);
  });
});

describe("customer paging", () => {
  it("uses the default page size when none is given or the value is unusable", () => {
    expect(clampPageSize(undefined)).toBe(DEFAULT_PAGE_SIZE);
    expect(clampPageSize(Number.NaN)).toBe(DEFAULT_PAGE_SIZE);
  });

  it("clamps page sizes to between 1 and the maximum", () => {
    expect(clampPageSize(0)).toBe(1);
    expect(clampPageSize(-5)).toBe(1);
    expect(clampPageSize(10_000)).toBe(MAX_PAGE_SIZE);
    expect(clampPageSize(12.9)).toBe(12);
  });

  it("accepts ordinary document ids as cursors and rejects anything unsafe", () => {
    expect(isValidCursor("supa-asha")).toBe(true);
    expect(isValidCursor("")).toBe(false);
    expect(isValidCursor(undefined)).toBe(false);
    expect(isValidCursor("a/b")).toBe(false);
    expect(isValidCursor("x".repeat(129))).toBe(true); // Firestore allows up to 1,500 bytes
    expect(isValidCursor("x".repeat(1500))).toBe(true);
    expect(isValidCursor("x".repeat(1501))).toBe(false);
    expect(isValidCursor("é".repeat(751))).toBe(false); // 1,502 bytes of UTF-8
    expect(isValidCursor(".")).toBe(false);
    expect(isValidCursor("..")).toBe(false);
    expect(isValidCursor("__reserved__")).toBe(false);
  });

  it("returns no next cursor when the rows fit on one page", () => {
    const rows = [{ id: "a" }, { id: "b" }];
    expect(takePage(rows, 2)).toEqual({ items: rows, nextCursor: null });
    expect(takePage([], 2)).toEqual({ items: [], nextCursor: null });
  });

  it("returns the page and a cursor at its last id when there is more, dropping the extra row", () => {
    const rows = [{ id: "a" }, { id: "b" }, { id: "c" }];
    expect(takePage(rows, 2)).toEqual({ items: [{ id: "a" }, { id: "b" }], nextCursor: "b" });
  });

  it("walks every row exactly once across pages, including legacy rows with no createdAt", () => {
    const all = Array.from({ length: 7 }, (_, i) => ({ id: `doc-${i}` }));
    const seen: string[] = [];
    let cursor: string | null = null;
    let remaining = all;
    for (let guard = 0; guard < 10; guard++) {
      const start: number = cursor ? remaining.findIndex((r) => r.id === cursor) + 1 : 0;
      const fetched = remaining.slice(start, start + 3 + 1);
      const { items, nextCursor } = takePage(fetched, 3);
      seen.push(...items.map((i) => i.id));
      cursor = nextCursor;
      if (!cursor) break;
    }
    expect(seen).toEqual(all.map((r) => r.id));
  });
});

describe("analytics windows", () => {
  it("starts an IST day at 18:30 UTC on the previous calendar day", () => {
    expect(istDayStartIso("2026-12-03")).toBe("2026-12-02T18:30:00.000Z");
    expect(istDayStartIso("2027-01-01")).toBe("2026-12-31T18:30:00.000Z");
  });

  it("puts the first instant of the day in that IST day, and the last instant of the day before it", () => {
    const start = istDayStartIso("2026-12-03");
    expect(istDay(start)).toBe("2026-12-03");
    expect(istDay(new Date(new Date(start).getTime() - 1).toISOString())).toBe("2026-12-02");
  });

  it("computes a trailing window that includes today", () => {
    expect(windowStartDay("2026-12-16", 14)).toBe("2026-12-03");
    expect(windowStartDay("2026-12-16", 1)).toBe("2026-12-16");
  });
});
