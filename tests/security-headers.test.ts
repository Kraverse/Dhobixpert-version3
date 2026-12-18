import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";

describe("security response headers", () => {
  it("sets transport, MIME, framing, referrer and browser-permission protections", async () => {
    const rules = await nextConfig.headers?.();
    const headers = rules?.find((rule) => rule.source === "/(.*)")?.headers ?? [];
    const values = Object.fromEntries(headers.map((header) => [header.key, header.value]));

    expect(values["Strict-Transport-Security"]).toContain("max-age=63072000");
    expect(values["X-Content-Type-Options"]).toBe("nosniff");
    expect(values["X-Frame-Options"]).toBe("DENY");
    expect(values["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(values["Permissions-Policy"]).toContain("camera=()");
    expect(values["Cross-Origin-Opener-Policy"]).toBe("same-origin");
  });

  it("starts CSP in report-only mode while external dependencies are inventoried", async () => {
    const rules = await nextConfig.headers?.();
    const headers = rules?.find((rule) => rule.source === "/(.*)")?.headers ?? [];
    const csp = headers.find((header) => header.key === "Content-Security-Policy-Report-Only")?.value ?? "";

    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(headers.some((header) => header.key === "Content-Security-Policy")).toBe(false);
  });
});
