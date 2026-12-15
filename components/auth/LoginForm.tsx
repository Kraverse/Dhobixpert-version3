"use client";

import { useState } from "react";
import { Icon } from "@/components/site/Icon";
import { signInWithGoogle } from "@/lib/auth";
import { SITE, whatsappLink } from "@/lib/site";
import "./auth.css";

type Message = { kind: "error" | "info"; text: string } | null;

/** Log in with Google only. */
export function LoginForm() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [name, setName] = useState<string | null>(null);

  async function login() {
    setBusy(true);
    setMessage(null);
    const result = await signInWithGoogle();
    setBusy(false);
    if (result.ok) {
      setName(result.name);
    } else if (result.reason === "not-connected") {
      setMessage({ kind: "info", text: "Login is not set up on this site yet. Please book on WhatsApp for now." });
    } else if (result.reason === "failed") {
      setMessage({ kind: "error", text: "Google sign-in did not work. Please try again." });
    }
  }

  if (name !== null) {
    return (
      <div className="auth-info" role="status">
        <p>
          <strong>Welcome{name ? `, ${name}` : ""}.</strong> You are logged in.
        </p>
      </div>
    );
  }

  return (
    <div className="auth">
      <button type="button" className="btn btn-line block google-btn" onClick={login} disabled={busy}>
        <Icon name="check" size={18} />
        {busy ? "Opening Google…" : "Continue with Google"}
      </button>

      {message && (
        <div className={message.kind === "error" ? "field-error" : "auth-info"} role={message.kind === "error" ? "alert" : "status"}>
          <p>{message.text}</p>
          {message.kind === "info" && (
            <a className="btn btn-orange block" href={whatsappLink("Hi DhobiXpert, I'd like to book a pickup.")} target="_blank" rel="noreferrer">
              Book on WhatsApp
            </a>
          )}
          {message.kind === "info" && <p className="small muted">Or call {SITE.phoneDisplay}.</p>}
        </div>
      )}
    </div>
  );
}
