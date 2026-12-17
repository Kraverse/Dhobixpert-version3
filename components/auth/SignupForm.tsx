"use client";

import Link from "next/link";
import { useState } from "react";
import { firstName } from "@/lib/customers";
import { useSession } from "@/lib/use-session";
import "./auth.css";

/** Creates a customer account with Google. Existing customers are linked, not duplicated. */
export function SignupForm() {
  const { user, checked } = useSession();
  const [busy, setBusy] = useState(false);

  function startSignup() {
    setBusy(true);
    window.location.assign("/auth/login?portal=signup");
  }

  if (!checked) return <p className="small muted">Checking your login…</p>;

  if (user) {
    const first = firstName(user.name);
    return (
      <div className="auth-card">
        <div className="auth-info" role="status">
          <p><strong>You are already logged in{first ? `, ${first}` : ""}.</strong> Signed in as {user.email}.</p>
        </div>
        <Link className="btn btn-orange block" href="/account">Go to my account</Link>
      </div>
    );
  }

  return (
    <>
      <div className="auth-card">
        <h2 className="auth-heading">New to DhobiXpert?</h2>
        <button type="button" className="btn btn-orange block google-btn" onClick={startSignup} disabled={busy}>
          {busy ? "Opening Google…" : "Sign up with Google"}
        </button>
        <p className="auth-switch">
          Already have an account? <Link href="/login">Log in</Link>
        </p>
      </div>
      <p className="auth-note">By continuing you agree to our terms and privacy policy.</p>
    </>
  );
}
