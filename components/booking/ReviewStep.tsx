"use client";

import { formatRupees, type buildQuote } from "@/lib/pricing";
import { formatPickupDay } from "@/lib/schedule";
import { SITE } from "@/lib/site";
import type { Details } from "@/lib/details";

type Quote = ReturnType<typeof buildQuote>;

/** Review the server-calculated quote and customer details before saving. */
export function ReviewStep({
  quote,
  pickupDate,
  details,
  onEdit,
  onBack,
  onSend,
  sending,
  sendError,
  priceConfirmationRequired,
}: {
  quote: Quote;
  pickupDate: string;
  details: Details;
  onEdit: (step: number) => void;
  onBack: () => void;
  onSend: () => void;
  sending: boolean;
  sendError: string | null;
  priceConfirmationRequired: boolean;
}) {
  return (
    <section aria-labelledby="step-review">
      <h2 id="step-review">Check your booking</h2>
      <ReviewBlock title="Services" onEdit={() => onEdit(0)}>
        <ul className="review-list">
          {quote.lines.map((line) => (
            <li key={line.id}>
              <span>{line.name}, {line.qty} {line.unit}</span>
              <span>{formatRupees(line.total)}</span>
            </li>
          ))}
          <li>
            <strong>Estimated total</strong>
            <strong>{formatRupees(quote.total)}</strong>
          </li>
        </ul>
        <p className="small muted">Delivery is {formatRupees(SITE.deliveryFee)}. Final amount is calculated by our booking system.</p>
      </ReviewBlock>
      <ReviewBlock title="Pickup" onEdit={() => onEdit(1)}>
        <p>{formatPickupDay(pickupDate)}, {SITE.pickupWindow}</p>
      </ReviewBlock>
      <ReviewBlock title="Your details" onEdit={() => onEdit(2)}>
        <p>{details.name}<br />{details.phone}<br />{details.address}, PIN {details.pin}</p>
        {details.note.trim() && <p className="small muted">Note: {details.note}</p>}
      </ReviewBlock>
      {priceConfirmationRequired && (
        <p className="send-error" role="status">The price above is the latest server-calculated amount. Confirm it to save your booking.</p>
      )}
      <div className="booking-bar">
        <button type="button" className="btn btn-line" onClick={onBack} disabled={sending}>Back</button>
        <button type="button" className="btn btn-orange" onClick={onSend} disabled={sending} aria-busy={sending}>
          {sending ? "Saving your booking..." : priceConfirmationRequired ? "Confirm updated price" : "Confirm and send on WhatsApp"}
        </button>
      </div>
      {sendError ? (
        <div className="send-error" role="alert">
          <p><strong>Your booking was not saved.</strong> {sendError}</p>
          <p className="small">Nothing was sent. Please try again. You can also call or WhatsApp us, and we will book it for you.</p>
        </div>
      ) : (
        <p className="small muted">Your booking is saved when you confirm. WhatsApp then opens so you can send it to us.</p>
      )}
    </section>
  );
}

function ReviewBlock({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <div className="review-block">
      <div className="review-head">
        <h3>{title}</h3>
        <button type="button" className="link-btn" onClick={onEdit}>Edit</button>
      </div>
      {children}
    </div>
  );
}
