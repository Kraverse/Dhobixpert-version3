import { describe, expect, it } from "vitest";

describe("GET /api/admin/orders?q= guards", () => {
  it("refuses a search with no admin session, before any lookup", async () => {
    const { GET } = await import("@/app/api/admin/orders/route");
    const { NextRequest } = await import("next/server");
    const r = await GET(new NextRequest("https://dhobixpert.example/api/admin/orders?q=asha"));
    expect(r.status).toBe(401);
  });
});
