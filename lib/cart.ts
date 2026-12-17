"use client";

import { useSyncExternalStore } from "react";
import { buildQuote, type Cart } from "./pricing";
import { SERVICES, clampQuantity } from "./services";
import { useServiceCatalog } from "./service-catalog-client";

/** The cart lives in the browser until the database is connected. */
const KEY = "dx-site-cart";
const EMPTY: Cart = {};
const listeners = new Set<() => void>();
let cache: Cart | null = null;

/** Keeps only known services with a valid quantity. */
function clean(value: unknown): Cart {
  const cart: Cart = {};
  if (value && typeof value === "object") {
    for (const service of SERVICES) {
      const qty = clampQuantity(service.unit, Number((value as Cart)[service.id]));
      if (qty) cart[service.id] = qty;
    }
  }
  return cart;
}

function read(): Cart {
  if (cache) return cache;
  try {
    cache = clean(JSON.parse(window.localStorage.getItem(KEY) ?? "{}"));
  } catch {
    cache = {};
  }
  return cache;
}

function write(next: Cart) {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private windows can block storage; the cart still works until reload.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    cache = null;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function setQty(id: string, value: number) {
  const service = SERVICES.find((s) => s.id === id);
  if (!service) return;
  const next = { ...read(), [id]: clampQuantity(service.unit, value) };
  if (!next[id]) delete next[id];
  write(next);
}

export function useCart() {
  const cart = useSyncExternalStore(subscribe, read, () => EMPTY);
  const services = useServiceCatalog();
  const activeServices = services.filter((service) => service.enabled);
  return { cart, setQty, services: activeServices, quote: buildQuote(cart, undefined, activeServices) };
}
