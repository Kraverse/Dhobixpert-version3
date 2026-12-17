"use client";

import { useState, type FormEvent } from "react";
import type { ManagedService } from "@/lib/service-catalog-core";
import { formatRupees } from "@/lib/pricing";

export function ServicePricingEditor({ initialServices }: { initialServices: ManagedService[] }) {
  const [services, setServices] = useState(initialServices);
  const [savedRates, setSavedRates] = useState(() => Object.fromEntries(initialServices.map((service) => [service.id, service.rate])));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function update(id: string, patch: Partial<ManagedService>) {
    setServices((current) => current.map((service) => service.id === id ? { ...service, ...patch } : service));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          services: Object.fromEntries(services.map((service) => [service.id, {
            rate: Number(service.rate),
            enabled: service.enabled,
          }])),
        }),
        cache: "no-store",
      });
      const result = await response.json().catch(() => ({})) as { kind?: string };
      if (response.ok && result.kind === "ok") {
        setSavedRates(Object.fromEntries(services.map((service) => [service.id, service.rate])));
        setMessage("Service rates saved. New customer quotes will use these rates.");
      } else if (result.kind === "not-connected") {
        setMessage("Database is not connected. Nothing was saved.");
      } else {
        setMessage("Could not save. Check the rates and try again.");
      }
    } catch {
      setMessage("Network problem. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save}>
      <div className="admin-notice" style={{ margin: "16px 0" }}>
        Changes apply to new quotes and bookings. Existing bookings keep the prices saved when they were created.
      </div>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead><tr><th>Service</th><th>Unit</th><th>Current rate</th><th>New rate (₹)</th><th>Available</th></tr></thead>
          <tbody>
            {services.map((service) => (
              <tr key={service.id}>
                <td><strong>{service.name}</strong><br /><span className="admin-small">{service.examples}</span></td>
                <td>{service.unit}</td>
                <td>{formatRupees(savedRates[service.id] ?? service.rate)} / {service.unit}</td>
                <td>
                  <input
                    className="service-rate-input"
                    type="number"
                    min="1"
                    max="100000"
                    step="0.01"
                    required
                    aria-label={`${service.name} rate in rupees`}
                    value={service.rate}
                    onChange={(event) => update(service.id, { rate: Number(event.target.value) })}
                  />
                </td>
                <td><label className="service-enabled"><input type="checkbox" checked={service.enabled} onChange={(event) => update(service.id, { enabled: event.target.checked })} /> Active</label></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="admin-section" style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <button className="admin-btn" type="submit" disabled={busy}>{busy ? "Saving…" : "Save service pricing"}</button>
        {message && <span className="admin-small" role="status">{message}</span>}
      </div>
    </form>
  );
}
