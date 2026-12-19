import type { Metadata } from "next";
import { GOOGLE_MAPS_URL, SITE } from "./site";

export const SITE_URL = SITE.url;

export const absoluteUrl = (path: string) => new URL(path, SITE_URL).toString();

/** Page metadata with a self-referencing canonical URL. Set per page so no page inherits another's. */
export function pageMetadata({
  path,
  title,
  description,
  indexable = true,
}: {
  path: string;
  title: string;
  description: string;
  indexable?: boolean;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: indexable ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      type: "website",
      url: absoluteUrl(path),
      siteName: SITE.name,
      title: `${title} | ${SITE.name}`,
      description,
      locale: "en_IN",
    },
  };
}

/**
 * LocalBusiness structured data. Only verified details are included: no opening hours,
 * coordinates, ratings or reviews, because those are not confirmed.
 */
export function localBusinessJsonLd() {
  const logo = absoluteUrl("/images/logo.png");
  return {
    "@context": "https://schema.org",
    "@type": "DryCleaningOrLaundry",
    "@id": `${SITE_URL}/#business`,
    name: SITE.name,
    url: SITE_URL,
    description: "Laundry and dry cleaning with doorstep pickup and delivery in Ambernath (East), Maharashtra.",
    telephone: SITE.phoneHref.replace("tel:", ""),
    email: SITE.email,
    image: logo,
    logo,
    address: {
      "@type": "PostalAddress",
      streetAddress: SITE.address.streetAddress,
      addressLocality: SITE.address.locality,
      addressRegion: SITE.address.region,
      postalCode: SITE.address.postalCode,
      addressCountry: SITE.address.country,
    },
    areaServed: { "@type": "City", name: SITE.address.locality },
    sameAs: [SITE.instagram, SITE.facebook, GOOGLE_MAPS_URL],
  };
}

/** Serialises JSON-LD for a script tag, escaping "<" so it cannot close the tag early. */
export const jsonLdString = (data: object) => JSON.stringify(data).replace(/</g, "\\u003c");
