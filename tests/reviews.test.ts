import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import nextConfig from "@/next.config";
import { localBusinessJsonLd } from "@/lib/seo";
import { EXTERNAL_LINK, GOOGLE_MAPS_URL, GOOGLE_WRITE_REVIEW_URL } from "@/lib/site";

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");
const PLACE_ID = "ChIJO3WnJdCT5zsR78OU9rKeCqc";

describe("Google review links", () => {
  it("use the DhobiXpert Google listing and the review form for the given place", () => {
    expect(GOOGLE_MAPS_URL).toBe(
      "https://www.google.com/maps/search/?api=1&query=DHOBI%20XPERT&query_place_id=ChIJO3WnJdCT5zsR78OU9rKeCqc",
    );
    expect(GOOGLE_WRITE_REVIEW_URL).toBe(
      "https://search.google.com/local/writereview?placeid=ChIJO3WnJdCT5zsR78OU9rKeCqc",
    );
    expect(GOOGLE_MAPS_URL).toContain(PLACE_ID);
    expect(GOOGLE_WRITE_REVIEW_URL).toContain(PLACE_ID);
  });

  it("opens external links in a new tab with noopener and noreferrer", () => {
    expect(EXTERNAL_LINK.target).toBe("_blank");
    expect(EXTERNAL_LINK.rel).toContain("noopener");
    expect(EXTERNAL_LINK.rel).toContain("noreferrer");
  });

  it("renders both buttons on the homepage section with the secure link attributes", () => {
    const src = read("../components/home/Reviews.tsx");
    expect(src).toContain('id="reviews"');
    expect(src).toContain("Read Google Reviews");
    expect(src).toContain("Write a Review");
    expect(src.match(/\{\.\.\.EXTERNAL_LINK\}/g)?.length).toBe(2);
  });

  it("is placed on the homepage and linked from the header", () => {
    expect(read("../app/page.tsx")).toContain("<Reviews />");
    expect(read("../components/site/Header.tsx")).toContain('["/#reviews", "Reviews"]');
  });

  it("invents no ratings, counts or testimonials", () => {
    const src = read("../components/home/Reviews.tsx");
    expect(src).not.toMatch(/\d(\.\d)?\s*(★|stars?|\/5)|rated|rating|testimonial|“|"[A-Z][a-z]+ [A-Z][a-z]+ says/i);
    expect(JSON.stringify(localBusinessJsonLd())).not.toMatch(/aggregateRating|reviewCount|"review"/);
  });

  it("lists the Google listing as a profile link in the business data", () => {
    expect(localBusinessJsonLd().sameAs).toContain(GOOGLE_MAPS_URL);
  });
});

describe("/reviews redirect", () => {
  it("permanently redirects /reviews to the Google listing", async () => {
    const rules = (await nextConfig.redirects!()) as { source: string; destination: string; statusCode?: number }[];
    const rule = rules.find((r) => r.source === "/reviews");
    expect(rule?.destination).toBe(GOOGLE_MAPS_URL);
    expect(rule?.statusCode).toBe(301);
  });
});
