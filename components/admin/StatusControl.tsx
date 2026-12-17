"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { TRACK_STEPS } from "@/lib/tracking";

const LABEL = Object.fromEntries(TRACK_STEPS.map((s) => [s.id, s.label])) as Record<string, string>;

export function StatusControl({ reference, from, to, isOwner = false }: {
  reference: string;
  from: string;
  to: string;
  isOwner?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentBlocked, setPaymentBlocked] = useState(false);
  const [overrideReason, setOverrideReason] = useState("");

  async function advance(reason?: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(reference)}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from, to, ...(reason ? { overrideReason: reason } : {}) }),
        cache: "no-store",
      });
      const data = (await res.json().catch(() => ({}))) as { kind?: string; current?: string; due?: number };
      if (res.ok && data.kind === "ok") {
        router.refresh();
        return;
      }
      if (data.kind === "conflict") {
        setError(`Already changed to ${LABEL[data.current ?? ""] ?? "another stage"}. Refreshing.`);
        router.refresh();
      } else if (data.kind === "payment-required") {
        setPaymentBlocked(true);
        setError(`Remaining balance: ₹${data.due ?? 0}. Record payment first, or use the owner override with a reason.`);
      } else if (data.kind === "not-connected") setError("Database not connected.");
      else if (res.status === 403) setError("Only the owner can approve this override.");
      else setError("Could not update. Check the reason and try again.");
    } catch {
      setError("Network problem. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function submitOverride(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (overrideReason.trim().length < 8) {
      setError("Enter a reason with at least 8 characters.");
      return;
    }
    void advance(overrideReason.trim());
  }

  return (
    <div className="status-control">
      <button type="button" className="admin-btn" onClick={() => void advance()} disabled={busy}>
        {busy ? "Saving…" : `Mark ${LABEL[to] ?? to}`}
      </button>
      {error && <span className="admin-small" role="status">{error}</span>}
      {isOwner && paymentBlocked && (
        <form onSubmit={submitOverride} className="delivery-override-form">
          <label htmlFor={`override-${reference}`}>Owner override reason</label>
          <input
            id={`override-${reference}`}
            value={overrideReason}
            onChange={(event) => setOverrideReason(event.target.value)}
            minLength={8}
            maxLength={240}
            required
            placeholder="Why is delivery approved without full payment?"
          />
          <button type="submit" className="admin-btn" disabled={busy || overrideReason.trim().length < 8}>
            {busy ? "Saving…" : "Owner override & deliver"}
          </button>
        </form>
      )}
    </div>
  );
}
