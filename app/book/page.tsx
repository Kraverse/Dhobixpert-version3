import type { Metadata } from "next";
import { BookingSoon } from "@/components/BookingSoon";
import { Header } from "@/components/site/Header";
import { PrototypeNote } from "@/components/site/PrototypeNote";

export const metadata: Metadata = { title: "Book a pickup" };

export default function BookPage() {
  return (
    <div className="app">
      <Header />
      <BookingSoon />
      <PrototypeNote />
    </div>
  );
}
