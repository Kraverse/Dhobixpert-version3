import type { Metadata } from "next";
import Link from "next/link";
import { ContactBar } from "@/components/site/ContactBar";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { MobileBar } from "@/components/site/MobileBar";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  path: "/terms",
  title: "Terms and conditions",
  description: "DhobiXpert terms: free pickup and delivery within 5 km, additional charges beyond 5 km, booking, pricing and cancellation.",
});

/** DRAFT: the wording below must be reviewed and approved by the business owner before launch. */
export default function TermsPage() {
  return (
    <div className="app page-seo">
      <ContactBar />
      <Header />
      <main className="seo-page">
        <div className="wrap seo-wrap">
          <nav className="seo-crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link> <span aria-hidden="true">›</span> <span>Terms and conditions</span>
          </nav>
          <h1>Terms and conditions</h1>
          <p className="lead">These terms apply to every pickup and delivery booked with DhobiXpert.</p>

          <section className="seo-section">
            <h2>Free pickup and delivery</h2>
            <ul className="seo-list">
              <li>Pickup and delivery are free within 5 km of our shop at {SITE.address.streetAddress}, {SITE.address.locality}, {SITE.address.region} {SITE.address.postalCode}.</li>
              <li>Additional charges may apply beyond 5 km. We tell you the charge before you confirm the booking.</li>
              <li>Pickup is between {SITE.pickupWindow} and delivery is between {SITE.deliveryWindow} on the day you choose.</li>
            </ul>
          </section>

          <section className="seo-section">
            <h2>Pricing</h2>
            <p>Rates shown on the website are estimates. We weigh or count your items at pickup and confirm the final total with you. If the total changes, we contact you for approval before we go ahead.</p>
          </section>

          <section className="seo-section">
            <h2>Booking, changes and cancellation</h2>
            <p>You can change or cancel a pickup before we collect it by calling {SITE.phoneDisplay} or messaging us on WhatsApp with your order reference.</p>
          </section>

          <section className="seo-section">
            <h2>Payment</h2>
            <p>You can pay by cash or UPI when we deliver, or choose online payment while booking.</p>
          </section>

          <section className="seo-section">
            <h2>Contact</h2>
            <p>
              {SITE.name}, {SITE.address.streetAddress}, {SITE.address.locality}, {SITE.address.region} {SITE.address.postalCode}.
              <br />
              Phone: <a href={SITE.phoneHref}>{SITE.phoneDisplay}</a> · Email: <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
            </p>
          </section>
        </div>
      </main>
      <Footer />
      <MobileBar />
    </div>
  );
}
