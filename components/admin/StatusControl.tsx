"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TRACK_STEPS } from "@/lib/tracking";

const LABEL = Object.fromEntries(TRACK_STEPS.map((s) => [s.id, s.label])) as Record<string, string>;

/**
 * Advances one booking to the next stage. The server re-checks the stage, so a stale page
 * gets a clear "changed by someone else" message instead of overwriting.
 */
export function StatusControl({ reference, from, to }: { reference: string; from: string; to: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function advance() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(reference)}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from, to }),
        cache: "no-store",
      });
      const data = (await res.json().catch(() => ({}))) as { kind?: string; current?: string; due?: number };
      if (res.ok && data.kind === "ok") {
        router.refresh();
        return;
      }
      if (data.kind === "conflict") setError(`Already changed to ${LABEL[data.current ?? ""] ?? "another stage"}. Refreshing.`);
      else if (data.kind === "payment-required") setError(`Record the remaining ₹${data.due ?? 0} before delivery.`);\n      else if (data.kind === "not-connected") setError("Database not connected.");
      else setError("Could not update. Try again.");
      if (data.kind === "conflict") router.refresh();
    } catch {
      setError("Network problem. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="status-control">
      <button type="button" className="admin-btn" onClick={advance} disabled={busy}>
        {busy ? "Saving…" : `Mark ${LABEL[to] ?? to}`}
      </button>
      {error && <span className="admin-small" role="status">{error}</span>}
    </div>
  );
}
