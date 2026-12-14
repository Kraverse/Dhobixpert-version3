import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "DhobiXpert | Laundry pickup in Ambernath East (prototype)",
    template: "%s | DhobiXpert",
  },
  description:
    "Laundry and dry cleaning with doorstep pickup and delivery in Ambernath (East), Maharashtra.",
  // Keep search engines away until the site is live.
  robots: { index: false },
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
