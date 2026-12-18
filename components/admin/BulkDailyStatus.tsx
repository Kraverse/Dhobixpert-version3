"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TRACK_STEPS } from "@/lib/tracking";

type Preview = { total: number; byStatus: Record<string, number> };
type Result = { updated: number; paymentBlocked: number; changedDuringRun: number; notEligible: number };

export function BulkDailyStatus({ initialDate }: { initialDate: string }) {
  const router = useRouter();
  const [date, setDate] = useState(initialDate);
  const [mode, setMode] = useState<"next" | "set">("next");
  const [target, setTarget] = useState("scheduled");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function loadPreview() {
    setBusy(true); setError(""); setResult(null); setPreview(null);
    try {
      const response = await fetch(`/api/admin/orders/bulk-status?pickupDate=${encodeURIComponent(date)}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok || data.kind !== "ok") throw new Error(data.kind === "too-many" ? "More than 400 orders on this date. Use individual updates." : "Could not load orders for this date.");
      setPreview({ total: data.total, byStatus: data.byStatus ?? {} });
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load preview."); }
    finally { setBusy(false); }
  }

  async function apply() {
    if (!preview) return;
    const action = mode === "next" ? "move eligible orders to their next stage" : `move eligible orders to ${TRACK_STEPS.find(s => s.id === target)?.label ?? target}`;
    const eligible = Object.entries(preview.byStatus).filter(([status]) => mode === "next" ? TRACK_STEPS.some(s => s.id === status && s.id !== "delivered") : TRACK_STEPS.some(s => s.id === status && TRACK_STEPS[TRACK_STEPS.findIndex(x => x.id === status) + 1]?.id === target)).reduce((n, [, count]) => n + count, 0);
    if (!window.confirm(`Pickup date: ${date}\nOrders on this date: ${preview.total}\nEligible to update: ${eligible}\n\nConfirm: ${action}?`)) return;
    setBusy(true); setError(""); setResult(null);
    try {
      const response = await fetch("/api/admin/orders/bulk-status", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pickupDate: date, mode, ...(mode === "set" ? { targetStatus: target } : {}) }),
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok || data.kind !== "ok") throw new Error(data.kind === "too-many" ? "More than 400 orders on this date. No changes made." : "Bulk update failed.");
      setResult(data); setPreview(null); router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Bulk update failed."); }
    finally { setBusy(false); }
  }

  return (
    <section className="admin-notice" style={{ marginTop: 16, padding: 16 }} aria-label="Bulk daily status update">
      <h2 style={{ margin: "0 0 8px", fontSize: 18 }}>Bulk daily status update</h2>
      <p className="admin-small" style={{ marginTop: 0 }}>Update orders together by pickup date. Only valid next-stage transitions are allowed.</p>
      <div className="admin-filters" style={{ alignItems: "end" }}>
        <label>Pickup date<br /><input type="date" value={date} onChange={e => { setDate(e.target.value); setPreview(null); setResult(null); }} /></label>
        <label>Action<br /><select value={mode} onChange={e => { setMode(e.target.value as "next" | "set"); setPreview(null); }}>
          <option value="next">Move all to next status</option>
          <option value="set">Set a status for all eligible orders</option>
        </select></label>
        {mode === "set" && <label>Target status<br /><select value={target} onChange={e => setTarget(e.target.value)}>
          {TRACK_STEPS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select></label>}
        <button type="button" className="admin-btn" disabled={busy || !date} onClick={() => void loadPreview()}>{busy ? "Please wait…" : "Preview orders"}</button>
      </div>
      {preview && <div style={{ marginTop: 12 }}>
        <strong>{preview.total} orders found for {date}</strong>
        <p className="admin-small">{Object.entries(preview.byStatus).map(([s, n]) => `${TRACK_STEPS.find(x => x.id === s)?.label ?? "Unknown"}: ${n}`).join(" · ") || "No orders"}</p>
        <button type="button" className="admin-btn" disabled={busy || preview.total === 0} onClick={() => void apply()}>Confirm bulk update</button>
      </div>}
      {result && <p role="status" className="admin-small" style={{ marginBottom: 0 }}>Updated: {result.updated} · Payment blocked: {result.paymentBlocked} · Changed meanwhile: {result.changedDuringRun} · Not eligible: {result.notEligible}</p>}
      {error && <p role="alert" className="admin-small">{error}</p>}
    </section>
  );
}
