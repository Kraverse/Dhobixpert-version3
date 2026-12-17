import type { Metadata } from "next";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { Header } from "@/components/site/Header";
import { PrototypeNote } from "@/components/site/PrototypeNote";

export const metadata: Metadata = { title: "Book a pickup" };
// The booking screen is independent of account storage. Render it immediately;
// saved customer details are loaded in the background by BookingFlow.
export const dynamic = "force-dynamic";

export default function BookPage() {
  return (
    <div className="app">
      <Header />
      <BookingFlow />
      <PrototypeNote />
    </div>
  );
}
