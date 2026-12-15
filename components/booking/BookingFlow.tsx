"use client";

import { useState } from "react";
import "./booking.css";
import { EMPTY_DETAILS, type Details } from "@/lib/details";
import { useCart } from "@/lib/cart";
import { makeReference } from "@/lib/reference";
import { customerOf, saveBooking } from "@/lib/bookings-db";
import { SITE } from "@/lib/site";
import { ConfirmationStep } from "./ConfirmationStep";
import { DetailsStep } from "./DetailsStep";
import { ReviewStep } from "./ReviewStep";
import { PickupDayStep } from "./PickupDayStep";
import { ServicesStep } from "./ServicesStep";

const STEPS = ["Services", "Pickup day", "Your details", "Review"] as const;

/** The multi-step booking screen. Steps are added one iteration at a time. */
export function BookingFlow() {
  const [step, setStep] = useState(0);
  const [pickupDate, setPickupDate] = useState<string | null>(null);
  const [details, setDetails] = useState<Details>(EMPTY_DETAILS);
  const { cart, setQty, quote } = useCart();
  const [reference, setReference] = useState<string | null>(null);

  function startNewBooking() {
    Object.keys(cart).forEach((id) => setQty(id, 0));
    setPickupDate(null);
    setDetails(EMPTY_DETAILS);
    setReference(null);
    setStep(0);
  }

  return (
    <main className="flow">
      <div className="wrap narrow">
        <h1>Book a pickup</h1>

        {step < 4 && (
        <ol className="booking-steps" aria-label="Booking progress">
          {STEPS.map((label, i) => (
            <li key={label} className={i === step ? "is-current" : i < step ? "is-done" : ""} aria-current={i === step ? "step" : undefined}>
              <span>{i + 1}</span> {label}
            </li>
          ))}
        </ol>
        )}

        {step === 0 && <ServicesStep onNext={() => setStep(1)} />}

        {step === 1 && (
          <PickupDayStep
            value={pickupDate}
            onChange={setPickupDate}
            onBack={() => setStep(0)}
            onNext={() => setStep(2)}
          />
        )}

        {step === 2 && (
          <DetailsStep
            value={details}
            onChange={setDetails}
            onBack={() => setStep(1)}
            onNext={() => setStep(3)}
          />
        )}

        {step === 3 && pickupDate && (
          <ReviewStep
            quote={quote}
            pickupDate={pickupDate}
            details={details}
            onEdit={setStep}
            onBack={() => setStep(2)}
            onSent={() => {
              const ref = makeReference();
              setReference(ref);
              setStep(4);
              // Saved in the background. WhatsApp still opens either way.
              void saveBooking({
                reference: ref,
                status: "booked",
                pickupDate,
                pickupWindow: SITE.pickupWindow,
                lines: quote.lines.map(({ id, name, unit, rate, qty, total }) => ({ id, name, unit, rate, qty, total })),
                subtotal: quote.subtotal,
                deliveryFee: quote.deliveryFee,
                total: quote.total,
                customer: customerOf(details),
              });
            }}
          />
        )}

        {step === 4 && reference && pickupDate && (
          <ConfirmationStep
            reference={reference}
            pickupDate={pickupDate}
            quote={quote}
            onNewBooking={startNewBooking}
          />
        )}

      </div>
    </main>
  );
}
