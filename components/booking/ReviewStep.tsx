"use client";

import { bookingLink } from "@/lib/booking";
import { formatRupees, type buildQuote } from "@/lib/pricing";
import { formatPickupDay } from "@/lib/schedule";
import { NEW_TAB, SITE } from "@/lib/site";
import type { Details } from "@/lib/details";

type Quote = ReturnType<typeof buildQuote>;

/** Step 4: check everything, then send the booking on WhatsApp. */
export function ReviewStep({
  quote,
  pickupDate,
  details,
  onEdit,
  onBack,
  onSent,
}: {
  quote: Quote;
  pickupDate: string;
  details: Details;
  onEdit: (step: number) => void;
  onBack: () => void;
  onSent: () => void;
}) {
  return (
    <section aria-labelledby="step-review">
      <h2 id="step-review">Check your booking</h2>

      <ReviewBlock title="Services" onEdit={() => onEdit(0)}>
        <ul className="review-list">
          {quote.lines.map((l) => (
            <li key={l.id}>
              <span>
                {l.name}, {l.qty} {l.unit}
              </span>
              <span>{formatRupees(l.total)}</span>
            </li>
          ))}
          <li>
            <strong>Estimated total</strong>
            <strong>{formatRupees(quote.total)}</strong>
          </li>
        </ul>
        <p className="small muted">Delivery is {formatRupees(SITE.deliveryFee)}. Final amount is confirmed on WhatsApp.</p>
      </ReviewBlock>

      <ReviewBlock title="Pickup" onEdit={() => onEdit(1)}>
        <p>
          {formatPickupDay(pickupDate)}, {SITE.pickupWindow}
        </p>
      </ReviewBlock>

      <ReviewBlock title="Your details" onEdit={() => onEdit(2)}>
        <p>
          {details.name}
          <br />
          {details.phone}
          <br />
          {details.address}, PIN {details.pin}
        </p>
        {details.note.trim() && <p className="small muted">Note: {details.note}</p>}
      </ReviewBlock>

      <div className="booking-bar">
        <button type="button" className="btn btn-line" onClick={onBack}>
          Back
        </button>
        <a className="btn btn-orange" href={bookingLink(quote, pickupDate, details)} onClick={onSent} {...NEW_TAB}>
          Send booking on WhatsApp
        </a>
      </div>
      <p className="small muted">
        Your booking is not saved on the website yet. WhatsApp sends it to us, and we confirm it with you there.
      </p>
    </section>
  );
}

function ReviewBlock({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <div className="review-block">
      <div className="review-head">
        <h3>{title}</h3>
        <button type="button" className="link-btn" onClick={onEdit}>
          Edit
        </button>
      </div>
      {children}
    </div>
  );
}
