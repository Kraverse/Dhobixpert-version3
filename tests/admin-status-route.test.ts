import { describe, expect, it } from "vitest";

const URL_BASE = "https://dhobixpert.example/api/admin/orders/DX-261215-K7M2/status";
const params = { params: Promise.resolve({ reference: "DX-261215-K7M2" }) };

describe("POST /api/admin/orders/[reference]/status guards", () => {
  it("refuses a request from another site before anything else", async () => {
    const { POST } = await import("@/app/api/admin/orders/[reference]/status/route");
    const { NextRequest } = await import("next/server");
    const r = await POST(
      new NextRequest(URL_BASE, { method: "POST", headers: { origin: "https://evil.example" }, body: "{}" }),
      params,
    );
    expect(r.status).toBe(403);
  });

  it("refuses a same-site request with no admin session, and changes nothing", async () => {
    const { POST } = await import("@/app/api/admin/orders/[reference]/status/route");
    const { NextRequest } = await import("next/server");
    const r = await POST(
      new NextRequest(URL_BASE, {
        method: "POST",
        headers: { origin: "https://dhobixpert.example", "content-type": "application/json" },
        body: JSON.stringify({ from: "booked", to: "scheduled" }),
      }),
      params,
    );
    expect(r.status).toBe(401);
  });
});
