import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { absoluteUrl, jsonLdString, localBusinessJsonLd, pageMetadata } from "@/lib/seo";
import { SEO_PAGES, SEO_PAGE_PATHS, getSeoPage } from "@/lib/seo-pages";
import { SERVICES } from "@/lib/services";
import { SITE, whatsappLink } from "@/lib/site";

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");
const OLD_NUMBER_DIGITS = ["93230", "9323025779", "919323025779"];

function sourceFiles(dir: string): string[] {
  return readdirSync(new URL(`../${dir}`, import.meta.url), { recursive: true })
    .map(String)
    .filter((name) => /\.(tsx?|css|md)$/.test(name) && !name.includes("node_modules"))
    .map((name) => `${dir}/${name}`);
}

describe("local service pages", () => {
  it("has a unique title, description and H1 on every page", () => {
    for (const key of ["title", "description", "h1"] as const) {
      const values = SEO_PAGES.map((page) => page[key]);
      expect(new Set(values).size, key).toBe(values.length);
    }
  });

  it("keeps meta descriptions within a useful length", () => {
    for (const page of SEO_PAGES) {
      expect(page.description.length, page.path).toBeGreaterThanOrEqual(90);
      expect(page.description.length, page.path).toBeLessThanOrEqual(160);
    }
  });

  it("only uses service ids that exist in the catalogue, so rates always match", () => {
    const ids = new Set(SERVICES.map((service) => service.id));
    for (const page of SEO_PAGES) {
      for (const id of page.serviceIds) expect(ids.has(id), `${page.path} -> ${id}`).toBe(true);
    }
  });

  it("has real content beyond a template: intro, several sections and FAQs", () => {
    for (const page of SEO_PAGES) {
      expect(page.intro.length, page.path).toBeGreaterThanOrEqual(2);
      expect(page.sections.length, page.path).toBeGreaterThanOrEqual(3);
      expect(page.faqs.length, page.path).toBeGreaterThanOrEqual(3);
    }
  });

  it("links only to other service pages that exist", () => {
    for (const page of SEO_PAGES) {
      expect(page.related.length, page.path).toBeGreaterThanOrEqual(2);
      expect(page.related).not.toContain(page.path);
      for (const path of page.related) expect(SEO_PAGE_PATHS).toContain(path);
    }
  });

  it("does not invent ratings, reviews, opening hours or coordinates", () => {
    const text = JSON.stringify(SEO_PAGES);
    expect(text).not.toMatch(/rating|★|stars|reviews?\b|opening hours|open (daily|24)|latitude|longitude/i);
  });

  it("uses the approved phone number for the public page and the WhatsApp message", () => {
    for (const page of SEO_PAGES) {
      expect(whatsappLink(page.whatsappMessage)).toMatch(/^https:\/\/wa\.me\/918237025779\?text=/);
    }
    expect(SITE.phoneHref).toBe("tel:+918237025779");
    expect(SITE.phoneDisplay).toBe("082370 25779");
  });
});

describe("LocalBusiness structured data", () => {
  const data = localBusinessJsonLd();

  it("uses a laundry and dry-cleaning business type", () => {
    expect(data["@context"]).toBe("https://schema.org");
    expect(data["@type"]).toBe("DryCleaningOrLaundry");
  });

  it("includes the verified business details", () => {
    expect(data.name).toBe("DhobiXpert");
    expect(data.url).toBe("https://dhobixpert.com");
    expect(data.telephone).toBe("+918237025779");
    expect(data.email).toBe("dhobixpert@gmail.com");
    expect(data.address).toEqual({
      "@type": "PostalAddress",
      streetAddress: "Shop No. 13, Telange Prestige, Navare Nagar",
      addressLocality: "Ambernath",
      addressRegion: "Maharashtra",
      postalCode: "421501",
      addressCountry: "IN",
    });
  });

  it("leaves out fields that are not verified", () => {
    for (const field of ["openingHours", "openingHoursSpecification", "geo", "aggregateRating", "review", "priceRange"]) {
      expect(data, field).not.toHaveProperty(field);
    }
  });

  it("serialises safely into a script tag", () => {
    const json = jsonLdString(data);
    expect(() => JSON.parse(json)).not.toThrow();
    expect(json).not.toContain("<");
  });
});

describe("robots and sitemap", () => {
  it("keeps private areas out of search and points to the sitemap", () => {
    const rules = robots();
    const disallow = [rules.rules].flat().flatMap((rule) => (rule as { disallow?: string[] }).disallow ?? []);
    for (const path of ["/admin", "/api/", "/account", "/auth/"]) expect(disallow).toContain(path);
    expect(rules.sitemap).toBe("https://dhobixpert.com/sitemap.xml");
  });

  it("lists exactly the public indexable pages with absolute URLs", () => {
    const urls = sitemap().map((entry) => entry.url).sort();
    expect(urls).toEqual(
      [
        "/",
        ...SEO_PAGE_PATHS,
        "/book",
        "/track",
        "/terms",
      ].map((path) => absoluteUrl(path)).sort(),
    );
    for (const url of urls) {
      expect(url).not.toMatch(/\/(admin|account|login|api|auth)/);
    }
  });
});

describe("canonical URLs and metadata", () => {
  it("gives every indexable page its own self-referencing canonical", () => {
    const paths = ["/", "/book", "/track", ...SEO_PAGE_PATHS];
    const canonicals = paths.map((path) => {
      const page = SEO_PAGES.find((item) => item.path === path);
      const meta = page
        ? pageMetadata({ path, title: page.title, description: page.description })
        : pageMetadata({ path, title: path, description: "x" });
      return meta.alternates?.canonical;
    });
    expect(new Set(canonicals).size).toBe(paths.length);
    expect(canonicals.every((value, i) => value === paths[i])).toBe(true);
  });

  it("keeps the login page out of search", () => {
    expect(read("../app/login/page.tsx")).toContain("robots: { index: false, follow: false }");
  });

  it("does not set one canonical in the root layout for every page", () => {
    expect(read("../app/layout.tsx")).not.toContain("canonical");
  });

  it("gives each service route its own page metadata", () => {
    for (const page of SEO_PAGES) {
      const file = `../app${page.path}/page.tsx`;
      expect(existsSync(new URL(file, import.meta.url)), page.path).toBe(true);
      expect(read(file)).toContain(`getSeoPage("${page.path}")`);
      expect(getSeoPage(page.path).title).toBe(page.title);
    }
  });
});

describe("source code safety", () => {
  it("does not leave the old business number anywhere in the site source", () => {
    for (const dir of ["app", "components", "lib", "preview", "scripts"]) {
      for (const file of sourceFiles(dir)) {
        const text = read(`../${file}`);
        for (const digits of OLD_NUMBER_DIGITS) expect(text, file).not.toContain(digits);
      }
    }
  });
});

describe("free pickup and delivery wording", () => {
  const FILES = ["app/page.tsx", "app/layout.tsx", "components/home/Hero.tsx", "components/home/WhyUs.tsx", "components/home/Faq.tsx", "lib/seo-pages.ts", "lib/assistant.ts"];

  it("never claims delivery is free everywhere in Ambernath", () => {
    for (const file of FILES) {
      expect(read(`../${file}`), file).not.toMatch(/no delivery charge in Ambernath|Yes\. There is no delivery charge/);
    }
  });

  it("attaches the 5 km condition and T&C reference wherever free delivery is advertised", () => {
    expect(read("../components/home/Hero.tsx")).toContain("Free pickup and delivery*");
    expect(read("../components/home/WhyUs.tsx")).toContain("Free pickup and delivery*");
    expect(read("../lib/site.ts")).toContain("*T&C apply. Free pickup and delivery within 5 km of our shop.");
  });

  it("states the 5 km rule on the terms page", () => {
    const terms = read("../app/terms/page.tsx");
    expect(terms).toContain("within 5 km");
    expect(terms).toContain("Additional charges may apply beyond 5 km");
  });
});
