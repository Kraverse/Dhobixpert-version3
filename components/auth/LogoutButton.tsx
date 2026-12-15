"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOutFirebase } from "@/lib/auth";

/** Ends the Firebase client session and clears the server cookie. */
export function LogoutButton({ redirectTo = "/admin/login" }: { redirectTo?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    await signOutFirebase();
    await fetch("/api/auth/session", { method: "DELETE" });
    router.replace(redirectTo);
  }

  return (
    <button type="button" className="btn btn-line" onClick={logout} disabled={busy}>
      {busy ? "Logging out…" : "Log out"}
    </button>
  );
}
