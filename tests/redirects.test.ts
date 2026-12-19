import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import nextConfig from "@/next.config";
import sitemap from "@/app/sitemap";

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");

// Retired URLs that Google indexed, and where each one permanently redirects.
const EXPECTED: Record<string, string> = {
  "/how-it-works": "/#how",
  "/faq": "/#faq",
  "/services": "/#services",
  "/about": "/#why",
  "/contact": "/#contact",
  "/reviews": "https://www.google.com/maps/search/?api=1&query=DHOBI%20XPERT&query_place_id=ChIJO3WnJdCT5zsR78OU9rKeCqc",
};

describe("retired URLs redirect permanently", () => {
  it("returns a 301 from each retired URL to the closest existing content", async () => {
    const rules = (await nextConfig.redirects!()) as { source: string; destination: string; statusCode?: number }[];
    for (const [source, destination] of Object.entries(EXPECTED)) {
      const rule = rules.find((r) => r.source === source);
      expect(rule, source).toBeDefined();
      expect(rule?.destination, source).toBe(destination);
      expect(rule?.statusCode, source).toBe(301);
    }
  });

  it("redirects only the six retired URLs", async () => {
    const rules = (await nextConfig.redirects!()) as { source: string }[];
    expect(rules.map((r) => r.source).sort()).toEqual(Object.keys(EXPECTED).sort());
  });

  it("every redirect target section exists on the homepage", () => {
    const sources = ["../components/home/HowItWorks.tsx", "../components/home/Faq.tsx", "../components/home/Services.tsx", "../components/home/WhyUs.tsx", "../components/site/Footer.tsx"]
      .map(read)
      .join("\n");
    for (const destination of new Set(Object.values(EXPECTED))) {
      if (!destination.includes("#")) continue;
      const id = destination.split("#")[1];
      expect(sources, destination).toContain(`id="${id}"`);
    }
  });

  it("keeps retired URLs out of the sitemap", () => {
    const urls = sitemap().map((entry) => entry.url);
    for (const path of Object.keys(EXPECTED)) {
      expect(urls.some((url) => url.endsWith(path)), path).toBe(false);
    }
  });
});
