import { SERVICES, type Service } from "./services";

export type ManagedService = Service & { enabled: boolean };
export type ServiceSetting = { rate: number; enabled: boolean };

export function defaultServiceCatalog(): ManagedService[] {
  return SERVICES.map((service) => ({ ...service, enabled: true }));
}

export function mergeServiceSettings(raw: unknown): ManagedService[] {
  const defaults = defaultServiceCatalog();
  if (!raw || typeof raw !== "object") return defaults;
  const settings = raw as Record<string, unknown>;
  return defaults.map((service) => {
    const value = settings[service.id];
    if (!value || typeof value !== "object") return service;
    const setting = value as Record<string, unknown>;
    const rate = setting.rate;
    const enabled = setting.enabled;
    return {
      ...service,
      rate: typeof rate === "number" && Number.isFinite(rate) && rate >= 1 && rate <= 100000
        ? Math.round(rate * 100) / 100
        : service.rate,
      enabled: typeof enabled === "boolean" ? enabled : true,
    };
  });
}

export function validateServiceSettings(value: unknown): value is Record<string, ServiceSetting> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  const ids = new Set(SERVICES.map((service) => service.id));
  if (Object.keys(input).length !== ids.size || Object.keys(input).some((id) => !ids.has(id))) return false;
  return SERVICES.every((service) => {
    const item = input[service.id];
    if (!item || typeof item !== "object" || Array.isArray(item)) return false;
    const setting = item as Record<string, unknown>;
    return typeof setting.rate === "number" && Number.isFinite(setting.rate)
      && setting.rate >= 1 && setting.rate <= 100000
      && Number.isFinite(Math.round(setting.rate * 100))
      && typeof setting.enabled === "boolean";
  });
}
