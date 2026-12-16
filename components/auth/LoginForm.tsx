"use client";

import { useEffect, useState } from "react";
import { SITE, whatsappLink } from "@/lib/site";
import "./auth.css";

type Message = { kind: "error" | "info"; text: string } | null;
type Me = { uid: string; email: string; name: string | null; isAdmin: boolean } | null;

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
    return () => { active = false; };
  }, []);

  function login() {
    setBusy(true);
    window.location.assign("/auth/login?portal=customer");
  }

  async function logout() {
    setBusy(true);
    await fetch("/api/auth/session", { method: "DELETE" });
    setMe(null);
    setBusy(false);
  }

  if (!checked) return <p className="small muted">Checking your login…</p>;
  if (me) return (
    <div className="auth">
      <div className="auth-info" role="status"><p><strong>Welcome{me.name ? `, ${me.name}` : ""}.</strong> You are logged in as {me.email}.</p></div>
      <button type="button" className="btn btn-line block" onClick={logout} disabled={busy}>{busy ? "Logging out…" : "Log out"}</button>
    </div>
  );

  return (
    <div className="auth">
      <button type="button" className="btn btn-line block google-btn" onClick={login} disabled={busy}>{busy ? "Opening Google…" : "Continue with Google"}</button>
      {message && <div className={message.kind === "error" ? "field-error" : "auth-info"} role={message.kind === "error" ? "alert" : "status"}><p>{message.text}</p></div>}
      <p className="small muted">Having trouble? Book on WhatsApp or call {SITE.phoneDisplay}.</p>
      <a className="btn btn-orange block" href={whatsappLink("Hi DhobiXpert, I'd like to book a pickup.")} target="_blank" rel="noreferrer">Book on WhatsApp</a>
    </div>
  );
}
