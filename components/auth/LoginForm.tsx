"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/site/Icon";
import { signInWithGoogle, signOutFirebase } from "@/lib/auth";
import { SITE, whatsappLink } from "@/lib/site";
import "./auth.css";

type Message = { kind: "error" | "info"; text: string } | null;
type Me = { uid: string; email: string; name: string | null; isAdmin: boolean } | null;

/** Customer login with Google only. Restores the session on refresh from the server cookie. */
export function LoginForm() {
  const [me, setMe] = useState<Me>(null);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d) => {
        if (active) setMe(d.user ?? null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setChecked(true);
      });
    return () => {
      active = false;
    };
  }, []);

  async function login() {
    setBusy(true);
    setMessage(null);
    const result = await signInWithGoogle();
    if (!result.ok) {
      setBusy(false);
      if (result.reason === "not-connected") {
        setMessage({ kind: "info", text: "Login is not set up on this site yet. Please book on WhatsApp for now." });
      } else if (result.reason === "failed") {
        setMessage({ kind: "error", text: "Google sign-in did not work. Please try again." });
      }
      return;
    }
    const response = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: result.idToken, portal: "customer" }),
    });
    setBusy(false);
    if (response.ok) {
      const data = await response.json();
      setMe(data.user);
      return;
    }
    await signOutFirebase();
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    if (data.error === "server-not-configured") {
      // Google sign-in works in the browser, but the server cannot start a session yet.
      setMessage({ kind: "info", text: "Google sign-in is ready, but our server is still being set up, so we cannot log you in yet. Please book on WhatsApp for now." });
    } else if (data.error === "profile-failed" || response.status === 503) {
      setMessage({ kind: "error", text: "We could not save your account right now. Please try again in a minute." });
    } else {
      setMessage({ kind: "error", text: "We could not log you in. Please try again." });
    }
  }

  async function logout() {
    setBusy(true);
    await signOutFirebase();
    await fetch("/api/auth/session", { method: "DELETE" });
    setMe(null);
    setBusy(false);
  }

  if (!checked) {
    return <p className="small muted">Checking your login…</p>;
  }

  if (me) {
    return (
      <div className="auth">
        <div className="auth-info" role="status">
          <p>
            <strong>Welcome{me.name ? `, ${me.name}` : ""}.</strong> You are logged in as {me.email}.
          </p>
        </div>
        <button type="button" className="btn btn-line block" onClick={logout} disabled={busy}>
          {busy ? "Logging out…" : "Log out"}
        </button>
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
