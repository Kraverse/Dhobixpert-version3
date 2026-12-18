import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAdminDb } from "@/lib/firebase-admin";
import { listPaymentOrders } from "@/lib/admin-payments";

vi.mock("@/lib/firebase-admin", () => ({ getAdminDb: vi.fn() }));

describe("listPaymentOrders", () => {
  const oldestCreatedAt = { toDate: () => new Date("2026-12-01T00:00:00.000Z") };
  const paymentDate = new Date("2026-12-17T10:00:00.000Z");
  const booking = {
    id: "DX-261218-ABCDEFGHJK",
    data: () => ({
      createdAt: oldestCreatedAt,
      total: 127.5,
      customer: { name: "Asha Rao", phone: "9876543210" },
    }),
  };
  const payment = {
    id: "pay-1",
    ref: { parent: { parent: { id: booking.id } } },
    data: () => ({
      amount: 27.5, method: "upi", note: "UPI", recordedBy: "Owner",
      createdAt: { toDate: () => paymentDate },
    }),
  };
  const override = {
    id: "override-1",
    ref: { parent: { parent: { id: booking.id } } },
    data: () => ({
      reason: "Customer requested exception", approvedBy: "Owner",
      amountDueAtApproval: 100, createdAt: { toDate: () => paymentDate },
    }),
  };

  const bookingsGet = vi.fn();
  const groupGets = new Map<string, ReturnType<typeof vi.fn>>();
  const collectionGroup = vi.fn((name: string) => ({
    where: vi.fn(() => ({
      orderBy: vi.fn(() => ({ get: groupGets.get(name) })),
    })),
  }));
  const collection = vi.fn(() => ({
    orderBy: vi.fn(() => ({
      limit: vi.fn(() => ({ get: bookingsGet })),
    })),
  }));

  beforeEach(() => {
    vi.clearAllMocks();
    groupGets.clear();
    groupGets.set("payments", vi.fn().mockResolvedValue({ docs: [payment] }));
    groupGets.set("paymentOverrides", vi.fn().mockResolvedValue({ docs: [override] }));
    bookingsGet.mockResolvedValue({ empty: false, docs: [booking] });
    vi.mocked(getAdminDb).mockResolvedValue({ collection, collectionGroup } as never);
  });

  it("loads histories with two collection-group queries instead of per-booking reads", async () => {
    const result = await listPaymentOrders();
    expect(result.kind).toBe("ok");
    if (result.kind === "ok") {
      expect(result.orders).toMatchObject([{
        reference: booking.id,
        total: 127.5,
        paid: 27.5,
        due: 100,
        status: "partial",
        payments: [{ id: "pay-1", amount: 27.5, method: "upi", note: "UPI", recordedBy: "Owner" }],
        overrides: [{ id: "override-1", reason: "Customer requested exception", approvedBy: "Owner", amountDueAtApproval: 100 }],
      }]);
    }
    expect(collectionGroup).toHaveBeenCalledTimes(2);
    expect(collectionGroup).toHaveBeenCalledWith("payments");
    expect(collectionGroup).toHaveBeenCalledWith("paymentOverrides");
    expect(bookingsGet).toHaveBeenCalledTimes(1);
  });

  it("returns an empty list without querying history when there are no bookings", async () => {
    bookingsGet.mockResolvedValue({ empty: true, docs: [] });
    expect(await listPaymentOrders()).toEqual({ kind: "ok", orders: [] });
    expect(collectionGroup).not.toHaveBeenCalled();
  });

  it("fails cleanly when Firebase Admin is unavailable", async () => {
    vi.mocked(getAdminDb).mockResolvedValue(null);
    expect(await listPaymentOrders()).toEqual({ kind: "not-connected" });
  });
});
