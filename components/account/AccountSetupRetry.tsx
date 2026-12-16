"use client";

import { useState } from "react";
import { SITE, whatsappLink } from "@/lib/site";
import "@/components/booking/booking.css";

type Variant = "not-connected" | "unavailable" | "missing";

const WARNING: Record<Variant, string> = {
  // Not connected means a setting on the website is missing. A retry cannot fix it, so say so.
  "not-connected": "My account is not switched on for this website yet. You are still signed in, and nothing has been changed.",
  unavailable: "We cannot reach your customer records right now. You are still signed in, and your details have not been changed.",
  missing: "Your account setup is not finished yet. Try again to finish it.",
};

const REPLY: Record<string, string> = {
  "no-account": "No account was found for this Google email. Please create an account from the sign-up page.",
  ambiguous: "We found more than one saved profile for this email, so we cannot link your account automatically. Please contact us so we can resolve it.",
  unavailable: "Still unavailable. Please try again in a moment.",
};

/** Shown instead of the profile form when the profile cannot be loaded. Never creates anything itself. */
export function AccountSetupRetry({ variant }: { variant: Variant }) {
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<string | null>(null);

  async function retry() {
    setBusy(true);
    setReply(null);
    try {
      const res = await fetch("/api/account/retry", { method: "POST", credentials: "same-origin" });
      const data = (await res.json().catch(() => ({}))) as { kind?: string };
      if (res.ok && (data.kind === "created" || data.kind === "linked" || data.kind === "existing")) {
        window.location.reload();
        return;
      }
      setReply(REPLY[data.kind ?? ""] ?? REPLY.unavailable);
    } catch {
      setReply(REPLY.unavailable);
    }
    setBusy(false);
  }

  if (variant === "not-connected") {
    return (
      <div className="auth-info" role="status">
        <p>{WARNING["not-connected"]}</p>
        <p className="small muted">To book or check on your account, contact us on WhatsApp or call {SITE.phoneDisplay}.</p>
        <a className="btn btn-line" href={whatsappLink("Hi DhobiXpert, I'd like help with my account.")} target="_blank" rel="noreferrer">
          Message us on WhatsApp
        </a>
      </div>
    );
  }

  return (
    <div className="field-error" role="alert">
      <p>{WARNING[variant]}</p>
      {reply && <p>{reply}</p>}
      <button type="button" className="btn" onClick={retry} disabled={busy}>
        {busy ? "Trying again..." : "Try again"}
      </button>
    </div>
  );
}
