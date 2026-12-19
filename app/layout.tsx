import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "DhobiXpert | Laundry Pickup & Delivery in Ambernath",
    template: "%s | DhobiXpert",
  },
  description:
    "Laundry pickup and delivery, dry cleaning and ironing in Ambernath (East), Maharashtra. Book online or on WhatsApp, with free pickup and delivery within 5 km*.",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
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

export const viewport: Viewport = {
  themeColor: "#084387",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
