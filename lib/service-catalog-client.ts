"use client";

import { useSyncExternalStore } from "react";
import { SERVICES, type Service } from "./services";

export type ClientService = Service & { enabled: boolean };
const DEFAULTS: ClientService[] = SERVICES.map((service) => ({ ...service, enabled: true }));
let catalog: ClientService[] = DEFAULTS;
let loading = false;
let loaded = false;
const listeners = new Set<() => void>();

function emit() { listeners.forEach((listener) => listener()); }

async function loadCatalog() {
  if (loading || loaded) return;
  loading = true;
  try {
    // Let the browser and Vercel edge cache the public catalogue response.
    const response = await fetch("/api/services");
    if (response.ok) {
      const data = await response.json() as { services?: unknown };
      if (Array.isArray(data.services)) {
        const byId = new Map((data.services as ClientService[]).map((service) => [service.id, service]));
        catalog = DEFAULTS.map((service) => {
          const current = byId.get(service.id);
          return current && typeof current.rate === "number" && typeof current.enabled === "boolean"
            ? { ...service, rate: current.rate, enabled: current.enabled }
            : service;
        });
      }
    }
  } catch {
    // Keep the bundled rates available if the public catalogue cannot be reached.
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

export function useServiceCatalog() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
