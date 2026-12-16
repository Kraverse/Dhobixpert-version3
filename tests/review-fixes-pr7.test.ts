import { readFileSync } from "node:fs";
import { describe, expect, it, vi, type Mock } from "vitest";
import { groupForPickups, windowStartMinutes, type AdminOrder } from "@/lib/admin-orders-core";
import { firstParam, isValidCursor } from "@/lib/admin-customers-core";

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");

vi.mock("@/lib/firebase-admin", () => ({ getAdminDb: vi.fn() }));

describe("customer tracking follows admin status updates", () => {
  it("shows the stage an admin has set (stored in status)", async () => {
    const { getAdminDb } = await import("@/lib/firebase-admin");
    const { lookupBooking } = await import("@/lib/bookings-admin");
    const data = { status: "cleaning", pickupDate: "2026-12-17", pickupWindow: "10 AM – 12 PM", lines: [], total: 0 };
    (getAdminDb as Mock).mockResolvedValue({
      collection: () => ({ doc: () => ({ get: async () => ({ exists: true, data: () => data }) }) }),
    });
    const r = await lookupBooking("DX-261217-AAAA");
    expect(r).toMatchObject({ kind: "found", booking: { stage: "cleaning", stageLabel: "Being cleaned" } });
  });

  it("falls back to Booked for an unknown status", async () => {
    const { getAdminDb } = await import("@/lib/firebase-admin");
    const { lookupBooking } = await import("@/lib/bookings-admin");
    (getAdminDb as Mock).mockResolvedValue({
      collection: () => ({ doc: () => ({ get: async () => ({ exists: true, data: () => ({ status: "mystery" }) }) }) }),
    });
    const r = await lookupBooking("DX-261217-BBBB");
    expect(r).toMatchObject({ kind: "found", booking: { stage: "booked" } });
  });
});

describe("customer table labels on narrow screens", () => {
  it("gives every customer cell a label that matches its column header", () => {
    const page = read("../app/admin/(protected)/customers/page.tsx");
    const headers = ["Name", "Email", "Phone", "Address", "Joined", "Last login"];
    for (const h of headers) expect(page).toContain(\`<th>\${h}</th>\`);
    for (const h of headers) expect(page).toContain(\`<td data-label="\${h}">\`);
    expect((page.match(/<td data-label=/g) ?? []).length).toBe(headers.length);
  });

  it("shows the label inside each cell in the narrow-screen rule, where the header is hidden", () => {
    const css = read("../components/admin/admin.css");
    const media = css.slice(css.indexOf("@media (max-width: 700px)"));
    expect(media).toMatch(/thead\s*\{\s*display:\s*none/);
    expect(media).toContain("content: attr(data-label)");
  });
});

function luminance(hex: string) {
  const h = hex.length === 4 ? hex.slice(1).split("").map((c) => c + c).join("") : hex.slice(1);
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe("active navigation contrast", () => {
  it("uses white text on a background with at least 4.5:1 contrast", () => {
    const tokens = Object.fromEntries([...read("../app/globals.css").matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{3,6})/g)].map((m) => [m[1], m[2]]));
    const css = read("../components/admin/admin.css");
    const rule = /\.admin-nav a\[aria-current="page"\]\s*\{([^}]*)\}/.exec(css);
    expect(rule).not.toBeNull();
    const bg = /(?:^|;)\s*background:\s*var\(--([\w-]+)\)/.exec(rule![1])?.[1];
    const fg = /(?:^|;)\s*color:\s*var\(--([\w-]+)\)/.exec(rule![1])?.[1];
    expect(bg && fg).toBeTruthy();
    expect(contrast(tokens[fg!], tokens[bg!])).toBeGreaterThanOrEqual(4.5);
  });
});

const order = (id: string, pickupWindow: string): AdminOrder =>
  ({ reference: id, status: "booked", statusLabel: "Booked", pickupDate: "2026-12-17", pickupWindow, subtotal: 0, deliveryFee: 0, total: 0, createdAt: null, customer: { name: "", phone: "", address: "", pin: "", note: "" }, lines: [] }) as AdminOrder;

describe("pickup window start times", () => {
  it("reads a shared meridiem as the start time of a range", () => {
    expect(windowStartMinutes("9-11 AM")).toBe(540);
    expect(windowStartMinutes("9 – 11 am")).toBe(540);
    expect(windowStartMinutes("11 AM - 1 PM")).toBe(660);
    expect(windowStartMinutes("10 AM – 12 PM")).toBe(600);
  });

  it("puts a 9-11 AM pickup before a 10 AM pickup on the same day", () => {
    const g = groupForPickups([order("late", "10 AM – 12 PM"), order("early", "9-11 AM")]);
    expect(g.toCollect.map((o) => o.reference)).toEqual(["early", "late"]);
  });
});

describe("repeated query parameters", () => {
  it("uses the first value of a repeated parameter and never throws", () => {
    expect(firstParam(["asha", "ravi"])).toBe("asha");
    expect(firstParam("asha")).toBe("asha");
    expect(firstParam([])).toBe("");
    expect(firstParam(undefined)).toBe("");
  });

  it("does not accept a repeated cursor as a document id", () => {
    expect(isValidCursor(firstParam(["abc", "def"]))).toBe(true);
    expect(isValidCursor(firstParam([]))).toBe(false);
  });
});

describe("long document ids as cursors", () => {
  it("accepts a 300-character id, which Firestore allows", () => {
    expect(isValidCursor("a".repeat(300))).toBe(true);
  });
});
