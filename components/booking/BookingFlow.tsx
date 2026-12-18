"use client";

import { useEffect, useRef, useState } from "react";
import "./booking.css";
import { EMPTY_DETAILS, type Details } from "@/lib/details";
import { useCart } from "@/lib/cart";
import { bookingLink } from "@/lib/booking";
import type { buildQuote } from "@/lib/pricing";
import { ConfirmationStep } from "./ConfirmationStep";
import { DetailsStep } from "./DetailsStep";
import { ReviewStep } from "./ReviewStep";
import { PickupDayStep } from "./PickupDayStep";
import { ServicesStep } from "./ServicesStep";

type Quote = ReturnType<typeof buildQuote>;
type BookingApiResponse = {
  kind?: string;
  reference?: string;
  quote?: Quote;
  pickupDate?: string;
};

const STEPS = ["Services", "Pickup day", "Your details", "Review"] as const;

/** The multi-step booking screen. Prices and booking creation are confirmed by the server. */
export function BookingFlow({ initialDetails }: { initialDetails?: Details } = {}) {
  const starting = initialDetails ?? EMPTY_DETAILS;
  const [step, setStep] = useState(0);
  const [pickupDate, setPickupDate] = useState<string | null>(null);
  const [details, setDetails] = useState<Details>(starting);
  const [savedDetails, setSavedDetails] = useState<Details | undefined>(initialDetails);
  const detailsEdited = useRef(false);
  const { cart, setQty, quote } = useCart();
  const [reference, setReference] = useState<string | null>(null);
  const [confirmedQuote, setConfirmedQuote] = useState<Quote | null>(null);
  const [priceConfirmationRequired, setPriceConfirmationRequired] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  useEffect(() => {
    if (initialDetails) return;
    const controller = new AbortController();
    fetch("/api/account/profile", { cache: "no-store", signal: controller.signal })
      .then(async (response) => response.ok ? response.json() : null)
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

  async function sendBooking() {
    if (sending || !pickupDate || quote.lines.length === 0) return;
    setSending(true);
    setSendError(null);
    const win = window.open("", "_blank");
    try {
      const priceFields = priceConfirmationRequired && confirmedQuote
        ? { confirmTotal: confirmedQuote.total }
        : { displayedTotal: quote.total };
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ cart, pickupDate, customer: details, ...priceFields }),
      });
      const result = await response.json().catch(() => ({})) as BookingApiResponse;

      if (response.status === 409 && result.kind === "price-confirmation-required" && result.quote) {
        win?.close();
        setConfirmedQuote(result.quote);
        setPriceConfirmationRequired(true);
        setSendError("Our service prices have changed. Review the updated total and confirm again.");
        return;
      }
      if (!response.ok || result.kind !== "ok" || !result.reference || !result.quote) {
        win?.close();
        setSendError(response.status === 503
          ? "Our booking system is temporarily unavailable. Please try again shortly."
          : "We could not save your booking. Check your details and try again.");
        return;
      }

      setConfirmedQuote(result.quote);
      setPriceConfirmationRequired(false);
      if (win) win.location.href = bookingLink(result.quote, pickupDate, details);
      setReference(result.reference);
      setStep(4);
    } catch {
      win?.close();
      setSendError("Network problem. Your booking was not saved. Please try again.");
    } finally {
      setSending(false);
    }
  }

  function startNewBooking() {
    Object.keys(cart).forEach((id) => setQty(id, 0));
    setPickupDate(null);
    detailsEdited.current = false;
    setDetails(savedDetails ?? starting);
    setReference(null);
    setConfirmedQuote(null);
    setPriceConfirmationRequired(false);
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
        {step === 1 && <PickupDayStep value={pickupDate} onChange={setPickupDate} onBack={() => setStep(0)} onNext={() => setStep(2)} />}
        {step === 2 && <DetailsStep value={details} onChange={updateDetails} onBack={() => setStep(1)} onNext={() => setStep(3)} />}
        {step === 3 && pickupDate && (
          <ReviewStep
            quote={confirmedQuote ?? quote}
            pickupDate={pickupDate}
            details={details}
            onEdit={setStep}
            onBack={() => setStep(2)}
            onSend={sendBooking}
            sending={sending}
            sendError={sendError}
            priceConfirmationRequired={priceConfirmationRequired}
          />
        )}
        {step === 4 && reference && pickupDate && confirmedQuote && (
          <ConfirmationStep reference={reference} pickupDate={pickupDate} quote={confirmedQuote} onNewBooking={startNewBooking} />
        )}
      </div>
    </main>
  );
}
