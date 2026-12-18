import type { Metadata } from "next";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { Header } from "@/components/site/Header";
import { PrototypeNote } from "@/components/site/PrototypeNote";

export const metadata: Metadata = { title: "Book a pickup" };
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
