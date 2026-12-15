"use client";

import { useState, type FormEvent } from "react";
import { Icon } from "@/components/site/Icon";
import type { LookupResult } from "@/lib/bookings-admin";
import { formatRupees } from "@/lib/pricing";
import { isValidReference, normaliseReference } from "@/lib/reference";
import { SITE, whatsappLink } from "@/lib/site";
import { TRACK_STEPS } from "@/lib/tracking";
import "./track.css";

type View =
  | { kind: "idle" }
  | { kind: "invalid" }
  | { kind: "loading"; reference: string }
  | { kind: "result"; reference: string; result: LookupResult };

/** Customers enter their booking reference; the server looks it up and returns public status only. */
export function TrackForm() {
  const [value, setValue] = useState("");
  const [view, setView] = useState<View>({ kind: "idle" });

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!isValidReference(value)) {
      setView({ kind: "invalid" });
      return;
    }
    const reference = normaliseReference(value);
    setView({ kind: "loading", reference });
    let result: LookupResult;
    try {
      const res = await fetch(`/api/track?ref=${encodeURIComponent(reference)}`, { cache: "no-store" });
      result = (await res.json()) as LookupResult;
    } catch {
      result = { kind: "failed" };
    }
    setView({ kind: "result", reference, result });
  }

  const currentStage = view.kind === "result" && view.result.kind === "found" ? view.result.booking.stage : null;
  const currentIndex = currentStage ? TRACK_STEPS.findIndex((s) => s.id === currentStage) : -1;

  return (
    <div className="track">
      <form className="track-form" onSubmit={submit} noValidate>
        <label htmlFor="track-ref">Booking reference</label>
        <div className="track-row">
          <input
            id="track-ref"
            value={value}
            placeholder="DX-261215-K7M2"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => setValue(e.target.value)}
            aria-invalid={view.kind === "invalid"}
            aria-describedby="track-help"
          />
          <button type="submit" className="btn btn-orange" disabled={view.kind === "loading"}>
            {view.kind === "loading" ? "Checking..." : "Check"}
          </button>
        </div>
        <span id="track-help" className="small muted">
          You get this reference when you send a booking. It looks like DX-261215-K7M2.
        </span>
        {view.kind === "invalid" && (
          <span className="field-error" role="alert">
            That does not look like a booking reference. Check it and try again.
          </span>
        )}
      </form>

      {view.kind === "result" && <ResultView reference={view.reference} result={view.result} />}

      <h2 className="track-h">How your order moves</h2>
      <ol className="track-steps">
        {TRACK_STEPS.map((step, i) => (
          <li key={step.id} className={currentIndex >= 0 && i <= currentIndex ? "is-done" : undefined}>
            <span className="track-dot" aria-hidden="true">
              <Icon name="check" size={14} />
            </span>
            <div>
              <strong>{step.label}</strong>
              <span className="small muted">{step.text}</span>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function ResultView({ reference, result }: { reference: string; result: LookupResult }) {
  const whatsapp = (
    <a
      className="btn btn-orange block"
      href={whatsappLink(`Hi DhobiXpert, please check my order ${reference}.`)}
      target="_blank"
      rel="noreferrer"
    >
      Ask on WhatsApp
    </a>
  );

  if (result.kind === "found") {
    const b = result.booking;
    return (
      <div className="track-result" role="status">
        <p>
          <strong>Reference {reference}</strong>
        </p>
        <p>
          Current status: <strong>{b.stageLabel}</strong>
        </p>
        <p className="small muted">
          Pickup: {b.pickupDate} · {b.pickupWindow}
        </p>
        <ul className="small">
          {b.lines.map((l) => (
            <li key={l.name}>
              {l.name}, {l.qty} {l.unit}
            </li>
          ))}
        </ul>
        <p className="small muted">Estimated total: {formatRupees(b.total)}</p>
      </div>
    );
  }

  if (result.kind === "not-found") {
    return (
      <div className="track-result" role="status">
        <p>
          <strong>We could not find reference {reference}.</strong>
        </p>
        <p className="muted">Check the reference. If you just sent a booking, wait a minute and try again.</p>
        {whatsapp}
        <p className="small muted">Or call {SITE.phoneDisplay}.</p>
      </div>
    );
  }

  if (result.kind === "not-connected") {
    return (
      <div className="track-result" role="status">
        <p>
          <strong>Order tracking is not connected on this copy of the website yet.</strong>
        </p>
        <p className="muted">Send us the reference on WhatsApp and we will tell you where your order is.</p>
        {whatsapp}
        <p className="small muted">Or call {SITE.phoneDisplay}.</p>
      </div>
    );
  }

  return (
    <div className="track-result" role="alert">
      <p>
        <strong>We could not check reference {reference} right now.</strong>
      </p>
      <p className="muted">Please try again in a moment, or send the reference to us on WhatsApp.</p>
      {whatsapp}
      <p className="small muted">Or call {SITE.phoneDisplay}.</p>
    </div>
  );
}
