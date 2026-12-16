"use client";

import { useEffect, useState } from "react";
import { SITE, whatsappLink } from "@/lib/site";
import { firstName } from "@/lib/customers";
import "./auth.css";

type Message = { kind: "error" | "info"; text: string } | null;
type Me = { uid: string; email: string; name: string | null; isAdmin: boolean } | null;

const ERRORS: Record<string, string> = {
  "no-account": "No account is linked to this Google email yet. Create an account first.",
  "account-review": "We found more than one saved profile for this Google email, so we cannot link it automatically. Please contact us so we can resolve it.",
  oauth: "Google sign-in did not finish. Please try again.",
};

export function LoginForm() {
  const [me, setMe] = useState<Me>(null);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d) => { if (active) setMe(d.user ?? null); })
      .catch(() => {})
      .finally(() => { if (active) setChecked(true); });
    const error = new URLSearchParams(window.location.search).get("error");
    if (error && ERRORS[error]) setMessage({ kind: "error", text: ERRORS[error] });
    return () => { active = false; };
  }, []);

  /** "login" never creates an account; "signup" creates one for a new Google email. */
  function start(portal: "customer" | "signup") {
    setBusy(true);
    window.location.assign(`/auth/login?portal=${portal}`);
  }

  async function logout() {
    setBusy(true);
    await fetch("/api/auth/session", { method: "DELETE" });
    setMe(null);
    setBusy(false);
  }

  if (!checked) return <p className="small muted">Checking your login…</p>;
  if (me) {
    const first = firstName(me.name);
    return (
      <div className="auth">
        <div className="auth-info" role="status">
          <p><strong>Welcome back{first ? `, ${first}` : ""}.</strong> You are logged in as {me.email}.</p>
        </div>
        <a className="btn btn-orange block" href="/account">Go to my account</a>
        <button type="button" className="btn btn-line block" onClick={logout} disabled={busy}>{busy ? "Logging out…" : "Log out"}</button>
      </div>
    );
  }

  return (
    <div className="auth">
      {message && <div className="field-error" role="alert"><p>{message.text}</p></div>}

      <h2 className="auth-heading">Already have an account?</h2>
      <button type="button" className="btn btn-line block google-btn" onClick={() => start("customer")} disabled={busy}>
        {busy ? "Opening Google…" : "Log in with Google"}
      </button>

      <h2 className="auth-heading">New to DhobiXpert?</h2>
      <button type="button" className="btn btn-orange block google-btn" onClick={() => start("signup")} disabled={busy}>
        {busy ? "Opening Google…" : "Create account with Google"}
      </button>

      <p className="small muted">Having trouble? Book on WhatsApp or call {SITE.phoneDisplay}.</p>
      <a className="btn btn-line block" href={whatsappLink("Hi DhobiXpert, I'd like to book a pickup.")} target="_blank" rel="noreferrer">Book on WhatsApp</a>
    </div>
  );
}
