"use client";

import Link from "next/link";
import { Icon } from "@/components/site/Icon";
import { formatRupees, type buildQuote } from "@/lib/pricing";
import { formatPickupDay } from "@/lib/schedule";
import { SITE } from "@/lib/site";

type Quote = ReturnType<typeof buildQuote>;

/** Shown after the booking is sent on WhatsApp. */
export function ConfirmationStep({
  reference,
  pickupDate,
  quote,
  onNewBooking,
}: {
  reference: string;
  pickupDate: string;
  quote: Quote;
  onNewBooking: () => void;
}) {
  return (
    <section className="confirm" aria-labelledby="step-confirm">
      <span className="confirm-icon" aria-hidden="true">
        <Icon name="check" size={28} />
      </span>
      <h2 id="step-confirm">Booking sent</h2>
      <p className="lead">
        Your booking reference is <strong>{reference}</strong>. Keep it for your records.
      </p>

      <div className="review-block">
        <p>
          <strong>Pickup:</strong> {formatPickupDay(pickupDate)}, {SITE.pickupWindow}
        </p>
        <p>
          <strong>Estimated total:</strong> {formatRupees(quote.total)}
        </p>
      </div>

      <p className="small muted">
        Your booking opened in WhatsApp. Please send it so we can confirm the pickup with you. If WhatsApp did not
        open, call {SITE.phoneDisplay}.
      </p>

      <div className="booking-bar">
        <Link className="btn btn-line" href="/">
          Back to home
        </Link>
        <button type="button" className="btn btn-orange" onClick={onNewBooking}>
          Book another pickup
        </button>
      </div>
    </section>
  );
}
