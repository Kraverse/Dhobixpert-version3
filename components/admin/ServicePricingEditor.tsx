"use client";
import { useMemo, useState, type FormEvent } from "react";
import type { ManagedService, ServiceSetting } from "@/lib/service-catalog-core";
import type { Unit } from "@/lib/services";
import { formatRupees } from "@/lib/pricing";
type Draft = { name: string; note: string; examples: string; unit: Unit; rate: string };
const emptyDraft: Draft = { name: "", note: "", examples: "", unit: "piece", rate: "" };
const slug = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 42).replace(/-+$/g, "");
export function ServicePricingEditor({ initialServices }: { initialServices: ManagedService[] }) {
  const [services, setServices] = useState(initialServices), [saved, setSaved] = useState(initialServices), [draft, setDraft] = useState<Draft>(emptyDraft);
  const [showAdd, setShowAdd] = useState(false), [busy, setBusy] = useState(false), [message, setMessage] = useState(""), [addError, setAddError] = useState("");
  const active = useMemo(() => services.filter((s) => !s.archived), [services]);
  function update(id: string, patch: Partial<ManagedService>) { setServices((all) => all.map((s) => s.id === id ? { ...s, ...patch } : s)); }
  function addService() {
    const id = slug(draft.name), rate = Number(draft.rate);
    if (!id || services.some((s) => s.id === id) || !draft.name.trim() || !draft.note.trim() || !draft.examples.trim() || !Number.isFinite(rate) || rate < 1 || rate > 100000) {
      setMessage("Enter valid details. Service names must be unique."); return;
    }
    const service: ManagedService = { id, name: draft.name.trim(), note: draft.note.trim(), examples: draft.examples.trim(), unit: draft.unit,
      rate: Math.round(rate * 100) / 100, photo: "https://images.pexels.com/photos/4210372/pexels-photo-4210372.jpeg?auto=compress&cs=tinysrgb&w=640",
      glyph: "M4 7h16M6 7l1 13h10l1-13M9 7V4h6v3", enabled: true };
    setServices((all) => [...all, service]); setDraft(emptyDraft); setShowAdd(false); setMessage("Added to the list. Save changes to publish it.");
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const payload: Record<string, ServiceSetting> = {};
    for (const s of services) payload[s.id] = { rate: Number(s.rate), enabled: s.enabled && !s.archived, archived: !!s.archived,
      service: { id: s.id, name: s.name, unit: s.unit, note: s.note, examples: s.examples, photo: s.photo, glyph: s.glyph } };
    try {
      const response = await fetch("/api/admin/services", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ services: payload }), cache: "no-store" });
      const result = await response.json().catch(() => ({})) as { kind?: string };
      if (response.ok && result.kind === "ok") { setSaved(services); setMessage("Saved. New quotes and bookings will use these services and prices."); }
      else setMessage(result.kind === "not-connected" ? "Database is not connected. Nothing was saved." : "Could not save. Check all names and prices.");
    } catch { setMessage("Network problem. Try again."); } finally { setBusy(false); }
  }
  function archive(service: ManagedService) {
    if (!service.archived && !window.confirm(`Archive "${service.name}"? It will disappear from new bookings. Existing bookings remain unchanged.`)) return;
    update(service.id, { archived: !service.archived, enabled: false });
  }
  return <form onSubmit={save}>
    <div className="admin-notice" style={{ margin: "16px 0" }}>Changes apply to new quotes and bookings. Existing bookings keep the service names and prices saved when they were created. Archived services are retained for history.</div>
    <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}><button type="button" className="admin-btn" aria-expanded={showAdd} aria-controls="service-add-panel" onClick={() => { setShowAdd((v) => !v); setMessage(""); setAddError(""); }}>＋ Add service</button></div>
    {showAdd && <section id="service-add-panel" className="service-add-panel" aria-labelledby="service-add-heading">
      <h2 id="service-add-heading">Add a service</h2><div className="service-form-grid">
        <label>Service name<input required maxLength={60} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Sofa Cleaning" /></label>
        <label>Price (₹)<input required type="number" min="1" max="100000" step="0.01" value={draft.rate} onChange={(e) => setDraft({ ...draft, rate: e.target.value })} placeholder="299" /></label>
        <label>Unit<select value={draft.unit} onChange={(e) => setDraft({ ...draft, unit: e.target.value as Unit })}><option value="kg">kg</option><option value="piece">piece</option><option value="pair">pair</option><option value="sq ft">sq ft</option></select></label>
        <label>Short description<input required maxLength={120} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} placeholder="What does this service include?" /></label>
        <label className="service-form-wide">Examples<input required maxLength={180} value={draft.examples} onChange={(e) => setDraft({ ...draft, examples: e.target.value })} placeholder="Items covered by this service" /></label>
      </div>{addError && <p className="service-add-error" role="alert">{addError}</p>}<div className="service-form-actions"><button type="button" className="admin-btn" onClick={() => setShowAdd(false)}>Cancel</button><button type="button" className="admin-btn" onClick={addService}>Add to list</button></div>
    </section>}
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Service details</th><th>Unit</th><th>Current rate</th><th>New rate (₹)</th><th>Available</th><th>Action</th></tr></thead><tbody>
      {active.map((service) => <tr key={service.id}>
        <td><label className="service-inline-field">Name<input className="service-detail-input" value={service.name} maxLength={60} required onChange={(e) => update(service.id, { name: e.target.value })}/></label><label className="service-inline-field">Description<input className="service-detail-input" value={service.note} maxLength={120} required onChange={(e) => update(service.id, { note: e.target.value })}/></label><label className="service-inline-field">Examples<input className="service-detail-input" value={service.examples} maxLength={180} required onChange={(e) => update(service.id, { examples: e.target.value })}/></label></td>
        <td><select className="service-rate-input" aria-label={service.name + " unit"} value={service.unit} onChange={(e) => update(service.id, { unit: e.target.value as Unit })}><option value="kg">kg</option><option value="piece">piece</option><option value="pair">pair</option><option value="sq ft">sq ft</option></select></td>
        <td>{formatRupees(saved.find((s) => s.id === service.id)?.rate ?? service.rate)} / {service.unit}</td>
        <td><input className="service-rate-input" type="number" min="1" max="100000" step="0.01" required aria-label={service.name + " rate"} value={service.rate} onChange={(e) => update(service.id, { rate: Number(e.target.value) })}/></td>
        <td><label className="service-enabled"><input type="checkbox" checked={service.enabled} onChange={(e) => update(service.id, { enabled: e.target.checked })}/> Active</label></td>
        <td><button type="button" className="service-archive-btn" onClick={() => archive(service)}>Archive</button></td>
      </tr>)}
      {services.filter((s) => s.archived).map((service) => <tr key={service.id}><td><strong>{service.name}</strong><br/><span className="admin-small">Archived · kept for existing booking history</span></td><td>{service.unit}</td><td>{formatRupees(service.rate)} / {service.unit}</td><td>—</td><td>Hidden</td><td><button type="button" className="service-archive-btn" onClick={() => update(service.id, { archived: false, enabled: true })}>Restore</button></td></tr>)}
    </tbody></table></div>
    <div className="admin-section service-form-actions"><button className="admin-btn" type="submit" disabled={busy}>{busy ? "Saving…" : "Save service changes"}</button>{message && <span className="admin-small" role="status">{message}</span>}</div>
  </form>;
}
