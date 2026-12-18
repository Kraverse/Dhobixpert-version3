"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function RecordPayment({ reference, due }: { reference: string; due: number }) {
  const router = useRouter();
  const [amount, setAmount] = useState(String(due));
  const [method, setMethod] = useState<"cod" | "upi" | "online">("cod");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference, amount: Number(amount), method, note }),
        cache: "no-store",
      });
      const result = await response.json().catch(() => ({})) as { kind?: string };
      if (response.ok && result.kind === "ok") {
        setMessage("Payment recorded.");
        setNote("");
        router.refresh();
      } else if (result.kind === "overpayment") setMessage("Amount is higher than the remaining due.");
      else if (result.kind === "not-connected") setMessage("Payment database is not connected.");
      else setMessage("Could not record payment. Check the amount and try again.");
    } catch {
      setMessage("Network problem. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (due <= 0) return <span className="admin-small">Fully paid</span>;
  return (
    <form onSubmit={submit} className="payment-entry-form">
      <label>Amount (₹)<input type="number" min="0.01" max={due} step="0.01" required value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
      <label>Method<select value={method} onChange={(event) => setMethod(event.target.value as typeof method)}>
        <option value="cod">Cash (COD)</option><option value="upi">UPI</option><option value="online">Online</option>
      </select></label>
      <label>Note (optional)<input maxLength={240} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Receipt / transaction note" /></label>
      <button className="admin-btn" type="submit" disabled={busy}>{busy ? "Saving…" : "Record payment"}</button>
      {message && <span className="admin-small" role="status">{message}</span>}
    </form>
  );
}
