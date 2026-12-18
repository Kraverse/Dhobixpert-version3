import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://dhobixpert.com"),
  title: {
    default: "DhobiXpert | Laundry Pickup & Delivery in Ambernath",
    template: "%s | DhobiXpert",
  },
  description:
    "Book doorstep laundry pickup and delivery in Ambernath East, Maharashtra. DhobiXpert makes everyday laundry simple and convenient.",
  alternates: {
    canonical: "/",
  },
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
    url: "https://dhobixpert.com",
    siteName: "DhobiXpert",
    title: "DhobiXpert | Laundry Pickup & Delivery in Ambernath",
    description:
      "Book doorstep laundry pickup and delivery in Ambernath East, Maharashtra.",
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
