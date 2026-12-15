"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AdminLoginForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function login() {
    setBusy(true);
    setError(null);
    window.location.assign("/auth/login?portal=admin");
  }

  return (
    <div className="auth">
      <button type="button" className="btn btn-line block google-btn" onClick={login} disabled={busy}>
        {busy ? "Opening Google…" : "Sign in with Google"}
      </button>
      {error && <div className="field-error" role="alert"><p>{error}</p></div>}
    </div>
  );
}
