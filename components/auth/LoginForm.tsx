"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SITE, whatsappLink } from "@/lib/site";
import { firstName } from "@/lib/customers";
import { useSession } from "@/lib/use-session";
import "./auth.css";

type Message = { kind: "error" | "info"; text: string } | null;

const ERRORS: Record<string, string> = {
  "no-account": "No account is linked to this Google email yet. Create an account first.",
  "account-review": "We found more than one saved profile for this Google email, so we cannot link it automatically. Please contact us so we can resolve it.",
  oauth: "Google sign-in did not finish. Please try again.",
};

export function LoginForm() {
  const { user: me, checked, logout: doLogout } = useSession();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  useEffect(() => {
    const error = new URLSearchParams(window.location.search).get("error");
    if (error && ERRORS[error]) setMessage({ kind: "error", text: ERRORS[error] });
  }, []);

  /** Login never creates an account; it only signs in an existing customer. */
  function startLogin() {
    setBusy(true);
    window.location.assign("/auth/login?portal=customer");
  }

  async function logout() {
    setBusy(true);
    await doLogout();
    setBusy(false);
  }

  if (!checked) return <p className="small muted">Checking your login…</p>;

  if (me) {
    const first = firstName(me.name);
    return (
      <>
        <div className="auth-card">
          <div className="auth-info" role="status">
            <p><strong>Welcome back{first ? `, ${first}` : ""}.</strong> You are logged in as {me.email}.</p>
          </div>
          <Link className="btn btn-orange block" href="/account">Go to my account</Link>
          <button type="button" className="btn btn-line block" onClick={logout} disabled={busy}>
            {busy ? "Logging out…" : "Log out"}
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="auth-card">
        {message && <div className="field-error" role="alert"><p>{message.text}</p></div>}
        <h2 className="auth-heading">Already have an account?</h2>
        <button type="button" className="btn btn-line block google-btn" onClick={startLogin} disabled={busy}>
          {busy ? "Opening Google…" : "Log in with Google"}
        </button>
        <p className="auth-switch">
          New to DhobiXpert? <Link href="/signup">Create an account</Link>
        </p>
      </div>
      <p className="auth-note">
        Having trouble? <a href={whatsappLink("Hi DhobiXpert, I need help logging in.")} target="_blank" rel="noreferrer">Book on WhatsApp</a> or call {SITE.phoneDisplay}.
      </p>
    </>
  );
}
