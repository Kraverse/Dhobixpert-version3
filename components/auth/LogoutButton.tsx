"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function LogoutButton({ redirectTo = "/admin/login" }: { redirectTo?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    await fetch("/api/auth/session", { method: "DELETE" });
    router.replace(redirectTo);
    router.refresh();
  }

  return <button type="button" className="btn btn-line" onClick={logout} disabled={busy}>{busy ? "Logging out…" : "Log out"}</button>;
}
