import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { SEO_PAGE_PATHS } from "@/lib/seo-pages";

/** Public, indexable pages only. Admin, account, login and API routes are left out. */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return ["/", ...SEO_PAGE_PATHS, "/book", "/track", "/terms"].map((path) => ({
    url: absoluteUrl(path),
    lastModified,
    changeFrequency: "weekly" as const,
    priority: path === "/" ? 1 : 0.8,
  }));
}
