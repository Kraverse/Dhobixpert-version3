import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAdminDb } from "@/lib/firebase-admin";
import { getBookingServiceCatalog } from "@/lib/service-catalog";
import { defaultServiceCatalog } from "@/lib/service-catalog-core";

vi.mock("@/lib/firebase-admin", () => ({ getAdminDb: vi.fn() }));

const services = defaultServiceCatalog();
const settings = Object.fromEntries(services.map((service) => [service.id, { rate: service.rate, enabled: service.enabled }]));

describe("getBookingServiceCatalog", () => {
  const get = vi.fn();
  const doc = vi.fn(() => ({ get }));
  const collection = vi.fn(() => ({ doc }));

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getAdminDb).mockResolvedValue({ collection } as never);
  });

  it("fails closed when the catalogue document is missing", async () => {
    get.mockResolvedValue({ exists: false, data: () => undefined });
    expect(await getBookingServiceCatalog()).toEqual({ kind: "failed" });
  });

  it("fails closed when the stored catalogue is incomplete", async () => {
    get.mockResolvedValue({ exists: true, data: () => ({ services: { "wash-fold": settings["wash-fold"] } }) });
    expect(await getBookingServiceCatalog()).toEqual({ kind: "failed" });
  });

  it("returns only a complete stored catalogue without default fallback", async () => {
    const custom = { ...settings, "wash-fold": { rate: 91.5, enabled: true } };
    get.mockResolvedValue({ exists: true, data: () => ({ services: custom }) });
    const result = await getBookingServiceCatalog();
    expect(result.kind).toBe("ok");
    if (result.kind === "ok") {
      expect(result.services.find((service) => service.id === "wash-fold")?.rate).toBe(91.5);
    }
  });

  it("reports a disconnected database", async () => {
    vi.mocked(getAdminDb).mockResolvedValue(null);
    expect(await getBookingServiceCatalog()).toEqual({ kind: "not-connected" });
  });
});
