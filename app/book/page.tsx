import type { Metadata } from "next";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { Header } from "@/components/site/Header";
import { PrototypeNote } from "@/components/site/PrototypeNote";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  path: "/book",
  title: "Book a pickup",
  description: "Book a laundry, dry cleaning or ironing pickup in Ambernath. Choose your services, a pickup day and a time window.",
});
// Booking data and saved customer details load in the browser after the page shell renders.
export default function BookPage() {
  return (
    <div className="app">
      <Header />
      <BookingFlow />
      <PrototypeNote />
    </div>
  );
}
