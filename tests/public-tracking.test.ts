import { beforeEach, describe, expect, it, vi } from "vitest";

const { getAdminDb } = vi.hoisted(() => ({ getAdminDb: vi.fn() }));
vi.mock("@/lib/firebase-admin", () => ({ getAdminDb }));

import { lookupBooking } from "@/lib/bookings-admin";

describe("public booking tracking", () => {
  beforeEach(() => getAdminDb.mockReset());

  it("returns progress and pickup details only, never customer or purchase details", async () => {
    const createdAt = new Date("2026-12-18T10:00:00.000Z");
    const get = vi.fn().mockResolvedValue({
      exists: true,
      data: () => ({
        status: "cleaning",
        pickupDate: "2026-12-20",
        pickupWindow: "10 AM - 12 PM",
        createdAt: { toDate: () => createdAt },
        customer: { name: "Asha", phone: "9876543210", address: "Private address", pin: "421501" },
        lines: [{ name: "Shirt", qty: 3, unit: "pcs" }],
        total: 250,
      }),
    });
    getAdminDb.mockResolvedValue({ collection: () => ({ doc: () => ({ get }) }) });

    const result = await lookupBooking("DX-261218-ABCDEFGHJK");

    expect(result).toEqual({
      kind: "found",
      booking: {
        reference: "DX-261218-ABCDEFGHJK",
        stage: "cleaning",
        stageLabel: "Being cleaned",
        pickupDate: "2026-12-20",
        pickupWindow: "10 AM - 12 PM",
        createdAt: createdAt.toISOString(),
      },
    });
    if (result.kind === "found") {
      expect(result.booking).not.toHaveProperty("customer");
      expect(result.booking).not.toHaveProperty("lines");
      expect(result.booking).not.toHaveProperty("total");
    }
  });

  it("returns not-found without exposing document data", async () => {
    getAdminDb.mockResolvedValue({
      collection: () => ({ doc: () => ({ get: async () => ({ exists: false }) }) }),
    });
    expect(await lookupBooking("DX-261218-ABCDEFGHJK")).toEqual({ kind: "not-found" });
  });
});
