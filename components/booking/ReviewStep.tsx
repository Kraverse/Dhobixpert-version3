"use client";

import { formatRupees, type buildQuote } from "@/lib/pricing";
import { formatPickupDay } from "@/lib/schedule";
import { SITE } from "@/lib/site";
import type { Details } from "@/lib/details";

type Quote = ReturnType<typeof buildQuote>;

/** Step 4: check everything, then send the booking on WhatsApp. */
export function ReviewStep({
  quote,
  pickupDate,
  details,
  onEdit,
  onBack,
  onSend,
  sending,
  sendError,
}: {
  quote: Quote;
  pickupDate: string;
  details: Details;
  onEdit: (step: number) => void;
  onBack: () => void;
  onSend: () => void;
  sending: boolean;
  sendError: string | null;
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
        <button type="button" className="btn btn-line" onClick={onBack} disabled={sending}>
          Back
        </button>
        <button type="button" className="btn btn-orange" onClick={onSend} disabled={sending} aria-busy={sending}>
          {sending ? "Saving your booking..." : "Confirm and send on WhatsApp"}
        </button>
      </div>
      {sendError ? (
        <div className="send-error" role="alert">
          <p>
            <strong>Your booking was not saved.</strong> {sendError}
          </p>
          <p className="small">
            Nothing was sent. Please try again. You can also call or WhatsApp us, and we will book it for you.
          </p>
        </div>
      ) : (
        <p className="small muted">
          Your booking is saved when you confirm. WhatsApp then opens so you can send it to us.
        </p>
      )}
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
