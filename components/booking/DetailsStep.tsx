"use client";

import { useState, type FormEvent } from "react";
import { EMPTY_DETAILS, validateDetails, type DetailErrors, type Details } from "@/lib/details";

/** Step 3: who to pick up from and where. Values are kept in the page only. */
export function DetailsStep({
  value,
  onChange,
  onBack,
  onNext,
}: {
  value: Details;
  onChange: (next: Details) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const [errors, setErrors] = useState<DetailErrors>({});
  const set = (field: keyof Details) => (e: { target: { value: string } }) =>
    onChange({ ...value, [field]: e.target.value });

  function submit(e: FormEvent) {
    e.preventDefault();
    const found = validateDetails(value ?? EMPTY_DETAILS);
    setErrors(found);
    if (Object.keys(found).length === 0) onNext();
  }

  return (
    <section aria-labelledby="step-details">
      <h2 id="step-details">Where should we pick up?</h2>
      <p className="muted">We use this to collect your laundry and send you updates on the order.</p>

      <form className="details" onSubmit={submit} noValidate>
        <Field id="d-name" label="Full name" error={errors.name}>
          <input id="d-name" autoComplete="name" value={value.name} onChange={set("name")} aria-invalid={!!errors.name} />
        </Field>
        <Field id="d-phone" label="Mobile number" error={errors.phone} hint="Indian mobile only. Enter the 10 digits after +91.">
          <div className="phone-input">
            <span className="phone-prefix" aria-hidden="true">+91</span>
            <input
              id="d-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="9172735664"
              maxLength={14}
              value={value.phone}
              onChange={set("phone")}
              aria-invalid={!!errors.phone}
              aria-describedby="d-phone-hint"
            />
          </div>
        </Field>
        <Field id="d-address" label="Flat, building and street" error={errors.address}>
          <textarea id="d-address" rows={3} autoComplete="street-address" value={value.address} onChange={set("address")} aria-invalid={!!errors.address} />
        </Field>
        <Field id="d-pin" label="PIN code" error={errors.pin}>
          <input id="d-pin" inputMode="numeric" autoComplete="postal-code" maxLength={6} value={value.pin} onChange={set("pin")} aria-invalid={!!errors.pin} />
        </Field>
        <Field id="d-note" label="Note for us (optional)" hint="For example: gate code, stains to check, or a preferred time.">
          <textarea id="d-note" rows={2} value={value.note} onChange={set("note")} />
        </Field>

        <div className="booking-bar">
          <button type="button" className="btn btn-line" onClick={onBack}>
            Back
          </button>
          <button type="submit" className="btn btn-orange">
            Continue
          </button>
        </div>
      </form>
    </section>
  );
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <span className="small muted" id={`${id}-hint`}>{hint}</span>}
      {error && (
        <span className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
