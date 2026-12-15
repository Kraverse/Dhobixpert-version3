"use client";

import { Icon } from "@/components/site/Icon";
import { useCart } from "@/lib/cart";
import { formatRupees } from "@/lib/pricing";
import { ON_REQUEST, SERVICES, UNIT_LABEL, clampQuantity, quantityStep, startingQuantity } from "@/lib/services";

/** Step 1: choose services and how much of each. */
export function ServicesStep({ onNext }: { onNext: () => void }) {
  const { cart, setQty, quote } = useCart();

  return (
    <section aria-labelledby="step-services">
      <h2 id="step-services">What do you need cleaned?</h2>
      <p className="muted">Prices are per unit. Pick what you need and set the amount.</p>

      <ul className="svc-list">
        {SERVICES.map((service) => {
          const qty = cart[service.id] ?? 0;
          const step = quantityStep(service.unit);
          return (
            <li key={service.id} className={`svc-row${qty ? " is-on" : ""}`}>
              <span className="svc-icon" aria-hidden="true">
                <Icon name="check" size={18} />
              </span>
              <div className="svc-info">
                <strong>{service.name}</strong>
                <span className="small muted">
                  {formatRupees(service.rate)} per {UNIT_LABEL[service.unit]} · {service.examples}
                </span>
              </div>
              {qty === 0 ? (
                <button
                  type="button"
                  className="btn btn-line svc-add"
                  onClick={() => setQty(service.id, startingQuantity(service.unit))}
                >
                  Add
                </button>
              ) : (
                <div className="stepper" role="group" aria-label={`Amount of ${service.name}`}>
                  <button
                    type="button"
                    aria-label="Decrease"
                    onClick={() => setQty(service.id, clampQuantity(service.unit, qty - step))}
                  >
                    −
                  </button>
                  <output aria-live="polite">
                    {qty} {UNIT_LABEL[service.unit]}
                  </output>
                  <button
                    type="button"
                    aria-label="Increase"
                    onClick={() => setQty(service.id, clampQuantity(service.unit, qty + step))}
                  >
                    +
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {ON_REQUEST.map((item) => (
        <p key={item.id} className="small muted on-request">
          <Icon name="chat" size={16} /> {item.name}: {item.note}. Ask us on WhatsApp after you book.
        </p>
      ))}

      <div className="booking-bar">
        <div>
          <span className="small muted">Estimated total</span>
          <strong>{formatRupees(quote.total)}</strong>
        </div>
        <button type="button" className="btn btn-orange" disabled={quote.lines.length === 0} onClick={onNext}>
          Continue
        </button>
      </div>
    </section>
  );
}
