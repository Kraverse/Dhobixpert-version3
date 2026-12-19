import type { Metadata } from "next";
import { ServicePage } from "@/components/seo/ServicePage";
import { pageMetadata } from "@/lib/seo";
import { getSeoPage } from "@/lib/seo-pages";

const page = getSeoPage("/laundry-service-ambernath");

export const metadata: Metadata = pageMetadata({
  path: page.path,
  title: page.title,
  description: page.description,
});

export default function Page() {
  return <ServicePage page={page} />;
}
