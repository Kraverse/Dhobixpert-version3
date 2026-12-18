"use client";
import { useSyncExternalStore } from "react";
import { SERVICES, type Service } from "./services";
export type ClientService = Service & { enabled: boolean; archived?: boolean };
const DEFAULTS: ClientService[] = SERVICES.map((service) => ({ ...service, enabled: true }));
let catalog: ClientService[] = DEFAULTS, loading = false, loaded = false;
const listeners = new Set<() => void>();
function emit() { listeners.forEach((listener) => listener()); }
async function loadCatalog() {
  if (loading || loaded) return; loading = true;
  try {
    const response = await fetch("/api/services", { cache: "no-store" });
    if (response.ok) { const data = await response.json() as { services?: unknown }; if (Array.isArray(data.services)) {
      const received = data.services as ClientService[], byId = new Map(received.map((service) => [service.id, service]));
      const known = DEFAULTS.map((service) => { const current = byId.get(service.id); return current && typeof current.rate === "number" ? { ...service, ...current } : service; });
      const knownIds = new Set(DEFAULTS.map((service) => service.id));
      catalog = [...known, ...received.filter((service) => !knownIds.has(service.id) && typeof service.id === "string" && typeof service.rate === "number" && typeof service.enabled === "boolean")];
    } }
  } catch { /* Keep bundled defaults if the public catalogue is unreachable. */ }
  finally { loaded = true; loading = false; emit(); }
}
function subscribe(listener: () => void) { listeners.add(listener); void loadCatalog(); return () => listeners.delete(listener); }
function getSnapshot() { return catalog; }
function getServerSnapshot() { return DEFAULTS; }
export function useServiceCatalog() { return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot); }
