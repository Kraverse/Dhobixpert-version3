import { SERVICES, type Service, type Unit } from "./services";
export type ManagedService = Service & { enabled: boolean; archived?: boolean };
export type ServiceSetting = { rate: number; enabled: boolean; service?: Omit<Service, "rate">; archived?: boolean };
const DEFAULT_PHOTO = "https://images.pexels.com/photos/4210372/pexels-photo-4210372.jpeg?auto=compress&cs=tinysrgb&w=640";
const DEFAULT_GLYPH = "M4 7h16M6 7l1 13h10l1-13M9 7V4h6v3";
export function defaultServiceCatalog(): ManagedService[] { return SERVICES.map((service) => ({ ...service, enabled: true })); }
function validUnit(value: unknown): value is Unit { return value === "kg" || value === "piece" || value === "pair" || value === "sq ft"; }
function validText(value: unknown, max: number): value is string { return typeof value === "string" && value.trim().length > 0 && value.trim().length <= max; }
function parseService(id: string, raw: unknown, fallback?: Service): ManagedService | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const item = raw as Record<string, unknown>, rate = item.rate, enabled = item.enabled, archived = item.archived === true;
  const source = item.service && typeof item.service === "object" ? item.service as Record<string, unknown> : fallback;
  if (!source || typeof rate !== "number" || !Number.isFinite(rate) || rate < 1 || rate > 100000 || typeof enabled !== "boolean") return null;
  if (!validText(source.name, 60) || !validUnit(source.unit) || !validText(source.note, 120) || !validText(source.examples, 180)) return null;
  return { id, name: source.name.trim(), rate: Math.round(rate * 100) / 100, unit: source.unit, note: source.note.trim(), examples: source.examples.trim(),
    photo: validText(source.photo, 500) ? source.photo.trim() : DEFAULT_PHOTO, glyph: validText(source.glyph, 300) ? source.glyph.trim() : DEFAULT_GLYPH,
    enabled: enabled && !archived, archived };
}
export function mergeServiceSettings(raw: unknown): ManagedService[] {
  const settings = raw && typeof raw === "object" && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
  const defaults = SERVICES.map((service) => parseService(service.id, settings[service.id] ?? { rate: service.rate, enabled: true, service }, service)).filter((s): s is ManagedService => !!s);
  const defaultIds = new Set(SERVICES.map((s) => s.id));
  const custom = Object.entries(settings).filter(([id]) => !defaultIds.has(id)).map(([id, value]) => parseService(id, value)).filter((s): s is ManagedService => !!s);
  return [...defaults, ...custom];
}
export function validateServiceSettings(value: unknown): value is Record<string, ServiceSetting> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length < SERVICES.length || entries.length > 100) return false;
  const ids = new Set<string>();
  const names = new Set<string>();
  for (const [id, raw] of entries) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || id.length > 48 || ids.has(id)) return false;
    ids.add(id);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
    const item = raw as Record<string, unknown>;
    if (typeof item.rate !== "number" || !Number.isFinite(item.rate) || item.rate < 1 || item.rate > 100000 || typeof item.enabled !== "boolean"
      || (item.archived !== undefined && typeof item.archived !== "boolean")) return false;
    const serviceData = (item.service && typeof item.service === "object" && !Array.isArray(item.service)) ? item.service as Record<string, unknown> : undefined;
    const fallback = SERVICES.find((service) => service.id === id);
    const name = serviceData?.name ?? fallback?.name;
    if (!validText(name, 60)) return false;
    const normalizedName = name.trim().toLocaleLowerCase("en-IN");
    if (names.has(normalizedName)) return false;
    names.add(normalizedName);
    if (item.service !== undefined) {
      if (!item.service || typeof item.service !== "object" || Array.isArray(item.service)) return false;
      const s = item.service as Record<string, unknown>;
      if ((s.id !== undefined && s.id !== id) || !validText(s.name, 60) || !validUnit(s.unit)
        || !validText(s.note, 120) || !validText(s.examples, 180)) return false;
      if (s.photo !== undefined && (typeof s.photo !== "string" || s.photo.length > 500)) return false;
      if (s.glyph !== undefined && (typeof s.glyph !== "string" || s.glyph.length > 300)) return false;
    } else if (!SERVICES.some((service) => service.id === id)) {
      return false;
    }
  }
  return SERVICES.every((service) => ids.has(service.id));
}
