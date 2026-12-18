import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/bookings/route";
import { getAdminDb } from "@/lib/firebase-admin";
import { getBookingServiceCatalog } from "@/lib/service-catalog";
import { defaultServiceCatalog } from "@/lib/service-catalog-core";
import { buildQuote } from "@/lib/pricing";
import { upcomingPickupDays } from "@/lib/schedule";
import { SITE } from "@/lib/site";

vi.mock("@/lib/firebase-admin", () => ({ getAdminDb: vi.fn() }));
vi.mock("@/lib/service-catalog", () => ({ getBookingServiceCatalog: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ rateLimitResponse: vi.fn().mockResolvedValue(null) }));
vi.mock("@/lib/booking-reference-server", () => ({ makeSecureReference: vi.fn(() => "DX-261218-ABCDEFGHJK") }));
vi.mock("firebase-admin/firestore", () => ({ FieldValue: { serverTimestamp: () => "SERVER_TIMESTAMP" } }));

const services = defaultServiceCatalog();
const cart = { "wash-fold": 1.5 };
const pickupDate = upcomingPickupDays()[0].iso;
const customer = { name: "Asha Rao", phone: "+91 98765 43210", address: "Flat 4, ABC Road", pin: "421501", note: "" };
const quote = buildQuote(cart, SITE.deliveryFee, services);
const request = (body: unknown, headers: Record<string, string> = {}) => new Request("https://dhobixpert.example/api/bookings", {
  method: "POST",
  headers: { origin: "https://dhobixpert.example", "content-type": "application/json", ...headers },
  body: typeof body === "string" ? body : JSON.stringify(body),
});

describe("POST /api/bookings", () => {
  const create = vi.fn();
  const doc = vi.fn(() => ({ create }));
  const collection = vi.fn(() => ({ doc }));

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getBookingServiceCatalog).mockResolvedValue({ kind: "ok", services });
    vi.mocked(getAdminDb).mockResolvedValue({ collection } as never);
  });

  it("rejects cross-origin requests", async () => {
    const response = await POST(request({}, { origin: "https://attacker.example" }));
    expect(response.status).toBe(403);
    expect(getBookingServiceCatalog).not.toHaveBeenCalled();
  });

  it("rejects non-JSON and oversized bodies", async () => {
    expect((await POST(request("{}", { "content-type": "text/plain" }))).status).toBe(415);
    const large = await POST(request("x".repeat(17000)));
    expect(large.status).toBe(413);
  });

  it("fails closed when the authoritative catalogue is unavailable", async () => {
    vi.mocked(getBookingServiceCatalog).mockResolvedValue({ kind: "failed" });
    const response = await POST(request({ cart, pickupDate, customer, displayedQuote: quote }));
    expect(response.status).toBe(503);
    expect(getAdminDb).not.toHaveBeenCalled();
  });

  it("does not create a booking until the customer confirms a changed server quote", async () => {
    const response = await POST(request({ cart, pickupDate, customer, displayedQuote: { ...quote, total: 0 } }));
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ kind: "price-confirmation-required", quote });
    expect(create).not.toHaveBeenCalled();
  });

  it("creates a booking using server rates, normalized details and a secure reference", async () => {
    const response = await POST(request({ cart, pickupDate, customer, displayedQuote: quote }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ kind: "ok", reference: "DX-261218-ABCDEFGHJK", quote, pickupDate });
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      reference: "DX-261218-ABCDEFGHJK",
      status: "booked",
      total: 127.5,
      lines: [{ id: "wash-fold", name: "Wash & Fold", unit: "kg", rate: 85, qty: 1.5, total: 127.5 }],
      customer: { name: "Asha Rao", phone: "9876543210", address: "Flat 4, ABC Road", pin: "421501", note: "" },
      createdAt: "SERVER_TIMESTAMP",
    }));
  });
});
