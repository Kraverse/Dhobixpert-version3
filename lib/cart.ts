"use client";
import { useMemo, useSyncExternalStore } from "react";
import { buildQuote, type Cart } from "./pricing";
import { clampQuantity } from "./services";
import { useServiceCatalog } from "./service-catalog-client";
const KEY = "dx-site-cart", EMPTY: Cart = {}, listeners = new Set<() => void>();
let cache: Cart | null = null;
function clean(value: unknown): Cart {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Cart = {};
  for (const [id, qty] of Object.entries(value as Record<string, unknown>)) {
    if (/^[a-z0-9-]{1,48}$/.test(id) && typeof qty === "number" && Number.isFinite(qty) && qty > 0) out[id] = qty;
  }
  return out;
}
function read(): Cart {
  if (cache) return cache;
  try { cache = clean(JSON.parse(window.localStorage.getItem(KEY) ?? "{}")); }
  catch { cache = {}; }
  return cache;
}
function write(next: Cart) {
  cache = next;
  try { window.localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  listeners.forEach((listener) => listener());
}
function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => { if (event.key !== KEY) return; cache = null; listener(); };
  listeners.add(listener); window.addEventListener("storage", onStorage);
  return () => { listeners.delete(listener); window.removeEventListener("storage", onStorage); };
}
export function useCart() {
  const storedCart = useSyncExternalStore(subscribe, read, () => EMPTY);
  const services = useServiceCatalog();
  const activeServices = services.filter((service) => service.enabled && !service.archived);
  // Drop stale ids and clamp legacy localStorage quantities to the current service unit rules.
  const cart = useMemo(() => {
    const next: Cart = {};
    for (const service of activeServices) {
      const qty = clampQuantity(service.unit, Number(storedCart[service.id]));
      if (qty > 0) next[service.id] = qty;
    }
    return next;
  }, [storedCart, activeServices]);
  function setQty(id: string, value: number) {
    const service = activeServices.find((item) => item.id === id);
    if (!service) return;
    const next = { ...cart }, qty = clampQuantity(service.unit, value);
    if (qty) next[id] = qty; else delete next[id];
    write(next);
  }
  return { cart, setQty, services: activeServices, quote: buildQuote(cart, undefined, activeServices) };
}
