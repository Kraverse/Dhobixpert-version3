import type { Metadata } from "next";
import { TrackForm } from "@/components/track/TrackForm";
import { ContactBar } from "@/components/site/ContactBar";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { PrototypeNote } from "@/components/site/PrototypeNote";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  path: "/track",
  title: "Track order",
  description: "Track your DhobiXpert laundry order with the booking reference you received when you booked.",
});

export default function TrackPage() {
  return (
    <div className="app">
      <ContactBar />
      <Header />
      <main className="flow">
        <div className="wrap narrow">
          <h1>Track your order</h1>
          <p className="lead">Enter the booking reference you received when you sent your booking.</p>
          <TrackForm />
        </div>
      </main>
      <Footer />
      <PrototypeNote />
    </div>
  );
}
