"use client";

import { useState, type FormEvent } from "react";
import { Icon } from "@/components/site/Icon";
import { isValidReference, normaliseReference } from "@/lib/reference";
import { SITE, whatsappLink } from "@/lib/site";
import { TRACK_STEPS } from "@/lib/tracking";
import "./track.css";

type Result = { kind: "idle" } | { kind: "invalid" } | { kind: "checked"; reference: string };

/** Customers enter their booking reference. Live status arrives with the database (Phase 4). */
export function TrackForm() {
  const [value, setValue] = useState("");
  const [result, setResult] = useState<Result>({ kind: "idle" });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!isValidReference(value)) {
      setResult({ kind: "invalid" });
      return;
    }
    setResult({ kind: "checked", reference: normaliseReference(value) });
  }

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
            aria-invalid={result.kind === "invalid"}
            aria-describedby="track-help"
          />
          <button type="submit" className="btn btn-orange">
            Check
          </button>
        </div>
        <span id="track-help" className="small muted">
          You get this reference when you send a booking. It looks like DX-261215-K7M2.
        </span>
        {result.kind === "invalid" && (
          <span className="field-error" role="alert">
            That does not look like a booking reference. Check it and try again.
          </span>
        )}
      </form>

      {result.kind === "checked" && (
        <div className="track-result" role="status">
          <p>
            <strong>Reference {result.reference}</strong>
          </p>
          <p className="muted">
            We cannot look up bookings on this website yet. Send us the reference on WhatsApp and we will tell you where
            your order is.
          </p>
          <a
            className="btn btn-orange block"
            href={whatsappLink(`Hi DhobiXpert, please check my order ${result.reference}.`)}
            target="_blank"
            rel="noreferrer"
          >
            Ask on WhatsApp
          </a>
          <p className="small muted">Or call {SITE.phoneDisplay}.</p>
        </div>
      )}

      <h2 className="track-h">How your order moves</h2>
      <ol className="track-steps">
        {TRACK_STEPS.map((step) => (
          <li key={step.id}>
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
