"use client";

import { useState, type FormEvent } from "react";
import "@/components/booking/booking.css";

type Values = { name: string; phone: string; address: string; pin: string };
type Errors = Partial<Record<keyof Values, string>>;

/** Edits the signed-in customer's own profile. Values are checked again on the server. */
export function ProfileForm({ initial }: { initial: Values }) {
  const [values, setValues] = useState<Values>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<{ kind: "idle" | "saving" | "saved" | "error"; text?: string }>({ kind: "idle" });

  const set = (field: keyof Values) => (e: { target: { value: string } }) => {
    setValues({ ...values, [field]: e.target.value });
    setStatus({ kind: "idle" });
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setStatus({ kind: "saving" });
    setErrors({});
    try {
      const response = await fetch("/api/account/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.kind === "saved") {
        setStatus({ kind: "saved", text: "Saved. Your details will be filled in when you book." });
        return;
      }
      if (response.status === 422 && data.errors) {
        setErrors(data.errors as Errors);
        setStatus({ kind: "error", text: "Please fix the highlighted fields." });
        return;
      }
      if (response.status === 401) {
        setStatus({ kind: "error", text: "Your login has ended. Log in again to save your details." });
        return;
      }
      setStatus({ kind: "error", text: "We could not save your details. Please try again." });
    } catch {
      setStatus({ kind: "error", text: "Check your internet connection and try again." });
    }
  }

  return (
    <form className="details" onSubmit={submit} noValidate>
      <Field id="p-name" label="Full name" error={errors.name}>
        <input id="p-name" autoComplete="name" value={values.name} onChange={set("name")} aria-invalid={!!errors.name} />
      </Field>
      <Field id="p-phone" label="Mobile number" error={errors.phone} hint="Indian mobile only. Enter the 10 digits after +91.">
        <div className="phone-input">
          <span className="phone-prefix" aria-hidden="true">+91</span>
          <input
            id="p-phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="9172735664"
            maxLength={14}
            value={values.phone}
            onChange={set("phone")}
            aria-invalid={!!errors.phone}
          />
        </div>
      </Field>
      <Field id="p-address" label="Flat, building and street" error={errors.address}>
        <textarea id="p-address" rows={3} autoComplete="street-address" value={values.address} onChange={set("address")} aria-invalid={!!errors.address} />
      </Field>
      <Field id="p-pin" label="PIN code" error={errors.pin}>
        <input id="p-pin" inputMode="numeric" autoComplete="postal-code" maxLength={6} value={values.pin} onChange={set("pin")} aria-invalid={!!errors.pin} />
      </Field>

      {status.kind === "error" && <div className="field-error" role="alert"><p>{status.text}</p></div>}
      {status.kind === "saved" && <div className="auth-info" role="status"><p>{status.text}</p></div>}

      <div className="booking-bar">
        <button type="submit" className="btn btn-orange" disabled={status.kind === "saving"}>
          {status.kind === "saving" ? "Saving…" : "Save my details"}
        </button>
        <a className="btn btn-line" href="/book">Book a pickup</a>
      </div>
    </form>
  );
}

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <span className="small muted">{hint}</span>}
      {error && <span className="field-error" role="alert">{error}</span>}
    </div>
  );
}
