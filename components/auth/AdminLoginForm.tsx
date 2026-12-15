"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signInWithGoogle, signOutFirebase } from "@/lib/auth";

/** Admin login: Google only. The server decides admin status, and it returns 403 for anyone else. */
export function AdminLoginForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function login() {
    setBusy(true);
    setError(null);
    const result = await signInWithGoogle();
    if (!result.ok) {
      setBusy(false);
      if (result.reason === "not-connected") setError("Admin login is not set up on this site yet.");
      else if (result.reason === "failed") setError("Google sign-in did not work. Please try again.");
      return;
    }
    const response = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: result.idToken, portal: "admin" }),
    });
    if (response.ok) {
      router.replace("/admin");
      return;
    }
    await signOutFirebase();
    setBusy(false);
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    if (response.status === 403) {
      setError("This Google account is not allowed to use the admin area.");
    } else if (data.error === "server-not-configured") {
      setError("Google sign-in works, but the server is not configured for admin login yet. Check the server settings (service account).");
    } else {
      setError("Admin login is not available right now. Please try again later.");
    }
  }

  return (
    <div className="auth">
      <button type="button" className="btn btn-line block google-btn" onClick={login} disabled={busy}>
        {busy ? "Checking…" : "Sign in with Google"}
      </button>
      {error && (
        <div className="field-error" role="alert">
          <p>{error}</p>
        </div>
      )}
    </div>
  );
}
