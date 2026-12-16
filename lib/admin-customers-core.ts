/**
 * Pure rules for the admin customer list. No Firebase imports, so these are unit-tested.
 * Customer documents come from the "customers" collection (see lib/customer-accounts-core.ts).
 */

export type AdminCustomer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  pin: string;
  createdAt: string | null;
  lastLoginAt: string | null;
  /** True when this profile was linked from an older profile. */
  linked: boolean;
};

const str = (v: unknown) => (typeof v === "string" ? v : "");

function iso(v: unknown): string | null {
  const maybe = v as { toDate?: () => Date } | null | undefined;
  const date = v instanceof Date ? v : maybe?.toDate?.();
  return date instanceof Date && !Number.isNaN(date.getTime()) ? date.toISOString() : null;
}

/** Maps one stored customer into the admin shape. Tolerates missing or odd fields. */
export function toAdminCustomer(id: string, data: Record<string, unknown>): AdminCustomer {
  return {
    id,
    name: str(data.name),
    email: str(data.email),
    phone: str(data.phone),
    address: str(data.address),
    pin: str(data.pin),
    createdAt: iso(data.createdAt),
    lastLoginAt: iso(data.lastLoginAt),
    linked: typeof data.linkedFromProfileId === "string",
  };
}

/** Case-insensitive search across name, email, phone and PIN. An empty query matches everyone. */
export function matchesCustomerQuery(c: AdminCustomer, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [c.name, c.email, c.phone, c.pin].some((field) => field.toLowerCase().includes(q));
}

export const MAX_PAGE_SIZE = 100;
export const DEFAULT_PAGE_SIZE = 50;

/** Clamps a requested page size to a safe range. */
export function clampPageSize(n: number | undefined): number {
  if (typeof n !== "number" || !Number.isFinite(n)) return DEFAULT_PAGE_SIZE;
  return Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(n)));
}

/** A query value can repeat (?q=a&q=b) and then arrives as an array. Use the first value; never throw. */
export function firstParam(value: string | string[] | undefined): string {
  const first = Array.isArray(value) ? value[0] : value;
  return typeof first === "string" ? first : "";
}

/**
 * A cursor is the id of the last document shown. Firestore ids are valid UTF-8 of at most 1,500
 * bytes, cannot contain "/", cannot be "." or "..", and cannot match the reserved form __x__.
 */
export function isValidCursor(value: string | undefined): value is string {
  if (typeof value !== "string" || value.length === 0) return false;
  if (new TextEncoder().encode(value).length > 1500) return false;
  if (value.includes("/") || value === "." || value === "..") return false;
  return !/^__.*__$/.test(value);
}

/**
 * Given rows fetched with one extra item (pageSize + 1), returns the page and the cursor for the
 * next page, or null when there is nothing after this page.
 */
export function takePage<T extends { id: string }>(rows: T[], pageSize: number): { items: T[]; nextCursor: string | null } {
  if (rows.length <= pageSize) return { items: rows, nextCursor: null };
  const items = rows.slice(0, pageSize);
  return { items, nextCursor: items[items.length - 1].id };
}
