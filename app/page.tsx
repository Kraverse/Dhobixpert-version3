import type { Metadata } from "next";
import { AssistantLoader } from "@/components/assistant/AssistantLoader";
import { Faq } from "@/components/home/Faq";
import { Reviews } from "@/components/home/Reviews";
import { Hero } from "@/components/home/Hero";
import { HowItWorks } from "@/components/home/HowItWorks";
import { Services } from "@/components/home/Services";
import { WhyUs } from "@/components/home/WhyUs";
import { ContactBar } from "@/components/site/ContactBar";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { MobileBar } from "@/components/site/MobileBar";
import { SITE_URL, jsonLdString, localBusinessJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: { absolute: "DhobiXpert | Laundry Pickup & Delivery in Ambernath" },
  description:
    "Laundry pickup and delivery, dry cleaning and ironing in Ambernath (East), Maharashtra. Book online or on WhatsApp, with free pickup and delivery within 5 km*.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "DhobiXpert",
    title: "DhobiXpert | Laundry Pickup & Delivery in Ambernath",
    description:
      "Laundry pickup and delivery, dry cleaning and ironing in Ambernath (East), Maharashtra.",
    locale: "en_IN",
  },
};

export default function HomePage() {
  return (
    <div className="app page-home">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(localBusinessJsonLd()) }}
      />
      <ContactBar />
      <Header />
      <main>
        <Hero />
        <Services />
        <HowItWorks />
        <WhyUs />
        <Reviews />
        <Faq />
      </main>
      <Footer />
      <MobileBar />
      <AssistantLoader />
    </div>
  );
}
