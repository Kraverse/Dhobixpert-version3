import type { Metadata } from "next";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { Header } from "@/components/site/Header";
import { PrototypeNote } from "@/components/site/PrototypeNote";
import { loadProfile } from "@/lib/customers-server";
import { currentPageUser } from "@/lib/session";
import type { Details } from "@/lib/details";

export const metadata: Metadata = { title: "Book a pickup" };
// Reads the login session, so the page is rendered per request.
export const dynamic = "force-dynamic";

/** Logged-in customers get their saved details filled in. Guests see an empty form, as before. */
export default async function BookPage() {
  const user = await currentPageUser();
  const loaded = user ? await loadProfile(user.uid) : null;
  // Only a loaded profile prefills the form. During an outage the form is simply empty, as for guests.
  const saved = loaded?.kind === "ok" ? loaded : null;
  const initialDetails: Details | undefined = saved
    ? {
        name: saved.profile.name || saved.name || "",
        phone: saved.profile.phone,
        address: saved.profile.address,
        pin: saved.profile.pin,
        note: "",
      }
    : undefined;

  return (
    <div className="app">
      <Header />
      <BookingFlow initialDetails={initialDetails} />
      <PrototypeNote />
    </div>
  );
}
