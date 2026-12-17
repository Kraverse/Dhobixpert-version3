"use client";

import { useEffect, useRef, useState } from "react";
import "./booking.css";
import { EMPTY_DETAILS, type Details } from "@/lib/details";
import { useCart } from "@/lib/cart";
import { makeReference } from "@/lib/reference";
import { customerOf, saveBooking } from "@/lib/bookings-db";
import { bookingLink } from "@/lib/booking";
import { SITE } from "@/lib/site";
import { ConfirmationStep } from "./ConfirmationStep";
import { DetailsStep } from "./DetailsStep";
import { ReviewStep } from "./ReviewStep";
import { PickupDayStep } from "./PickupDayStep";
import { ServicesStep } from "./ServicesStep";

const STEPS = ["Services", "Pickup day", "Your details", "Review"] as const;

/** The multi-step booking screen. Steps are added one iteration at a time. */
export function BookingFlow({ initialDetails }: { initialDetails?: Details } = {}) {
  const starting = initialDetails ?? EMPTY_DETAILS;
  const [step, setStep] = useState(0);
  const [pickupDate, setPickupDate] = useState<string | null>(null);
  const [details, setDetails] = useState<Details>(starting);
  const [savedDetails, setSavedDetails] = useState<Details | undefined>(initialDetails);
  const detailsEdited = useRef(false);
  const { cart, setQty, quote } = useCart();
  const [reference, setReference] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  // Profile lookup must never hold up the booking screen. Fetch it after the
  // first render, and do not overwrite anything if the customer has started typing.
  useEffect(() => {
    if (initialDetails) return;
    const controller = new AbortController();

    fetch("/api/account/profile", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return null;
        return response.json();
      })
      .then((data) => {
        if (!data || data.kind !== "ok" || !data.profile) return;
        const loaded: Details = {
          name: typeof data.profile.name === "string" ? data.profile.name : data.name || "",
          phone: typeof data.profile.phone === "string" ? data.profile.phone : "",
          address: typeof data.profile.address === "string" ? data.profile.address : "",
          pin: typeof data.profile.pin === "string" ? data.profile.pin : "",
          note: "",
        };
        setSavedDetails(loaded);
        if (!detailsEdited.current) setDetails(loaded);
      })
      .catch(() => {
        // Guests and temporary profile/database failures can still book normally.
      });

    return () => controller.abort();
  }, [initialDetails]);

  function updateDetails(next: Details) {
    detailsEdited.current = true;
    setDetails(next);
  }

  /**
   * Save first. WhatsApp opens and the confirmation shows only after the save succeeds.
   * A blank window is opened right away, while the click still counts as a user action,
   * so the browser does not block it; it is sent to WhatsApp after the save.
   */
  async function sendBooking() {
    if (sending || !pickupDate || quote.lines.length === 0) return;
    setSending(true);
    setSendError(null);
    const ref = makeReference();
    const win = window.open("", "_blank");
    const result = await saveBooking({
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
    setSending(false);
    if (!result.ok) {
      win?.close();
      setSendError(
        result.reason === "not-connected"
          ? "Online booking is not connected on this copy of the website."
          : "We could not reach our booking system. Check your internet connection and try again.",
      );
      return;
    }
    if (win) win.location.href = bookingLink(quote, pickupDate, details);
    setReference(ref);
    setStep(4);
  }

  function startNewBooking() {
    Object.keys(cart).forEach((id) => setQty(id, 0));
    setPickupDate(null);
    detailsEdited.current = false;
    setDetails(savedDetails ?? starting);
    setReference(null);
    setSendError(null);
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
            onChange={updateDetails}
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
            onSend={sendBooking}
            sending={sending}
            sendError={sendError}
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
