import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";
import { ContactBar } from "@/components/site/ContactBar";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { PrototypeNote } from "@/components/site/PrototypeNote";

export const metadata: Metadata = { title: "Track order" };

export default function TrackPage() {
  return (
    <div className="app">
      <ContactBar />
      <Header />
      <ComingSoon
        title="Track your order"
        text="Online order tracking is coming in a later phase. Message or call us and we will tell you where your order is."
        message="Hi DhobiXpert, I'd like to check my order."
      />
      <Footer />
      <PrototypeNote />
    </div>
  );
}
