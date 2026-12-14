"use client";

import { useCart } from "@/lib/cart";
import { formatRupees } from "@/lib/pricing";
import { ComingSoon } from "./ComingSoon";

/** Shows what was chosen on the front page and carries it into WhatsApp. */
export function BookingSoon() {
  const { quote } = useCart();
  const chosen = quote.lines.map((l) => `${l.name} (${l.qty} ${l.unit})`).join(", ");

  return (
    <ComingSoon
      title="Book a pickup"
      text="Online booking is the next part we are building. For now, book with us on WhatsApp or by phone."
      message={
        chosen
          ? `Hi DhobiXpert, I'd like to book a pickup for: ${chosen}.`
          : "Hi DhobiXpert, I'd like to book a pickup."
      }
    >
      {quote.lines.length > 0 && (
        <ul className="soon-list">
          {quote.lines.map((line) => (
            <li key={line.id}>
              <span>
                {line.name}, {line.qty} {line.unit}
              </span>
              <span>{formatRupees(line.total)}</span>
            </li>
          ))}
          <li>
            <strong>Estimated total</strong>
            <strong>{formatRupees(quote.total)}</strong>
          </li>
        </ul>
      )}
    </ComingSoon>
  );
}
