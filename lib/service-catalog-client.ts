"use client";
import { useSyncExternalStore } from "react";
import { SERVICES, type Service } from "./services";
export type ClientService = Service & { enabled: boolean; archived?: boolean };
const DEFAULTS: ClientService[] = SERVICES.map((service) => ({ ...service, enabled: true }));
let catalog: ClientService[] = DEFAULTS, loading = false, loaded = false;
const listeners = new Set<() => void>();
function emit() { listeners.forEach((listener) => listener()); }
async function loadCatalog() {
  if (loading || loaded) return;
  loading = true;
  try {
    const response = await fetch("/api/services", { cache: "no-store" });
    if (response.ok) {
      const data = await response.json() as { services?: unknown };
      if (Array.isArray(data.services)) {
        // The public endpoint returns the complete active catalogue. Do not merge missing
        // built-ins back in: a missing built-in may have been intentionally disabled/archived.
        catalog = (data.services as ClientService[]).filter((service) =>
          service && typeof service.id === "string" && typeof service.name === "string"
          && typeof service.rate === "number" && Number.isFinite(service.rate)
          && typeof service.enabled === "boolean" && service.enabled && !service.archived
        );
      }
    }
  } catch {
    // Keep bundled defaults if the public catalogue is unreachable.
  } finally {
    loaded = true;
    loading = false;
    emit();
  }
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  void loadCatalog();
  return () => listeners.delete(listener);
}
function getSnapshot() { return catalog; }
function getServerSnapshot() { return DEFAULTS; }
export function useServiceCatalog() { return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot); }
