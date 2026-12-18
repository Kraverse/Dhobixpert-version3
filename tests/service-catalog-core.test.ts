import { describe, expect, it } from "vitest";
import { defaultServiceCatalog, mergeServiceSettings, validateServiceSettings, type ServiceSetting } from "@/lib/service-catalog-core";

const defaults = defaultServiceCatalog();
function settingMap(): Record<string, ServiceSetting> {
  return Object.fromEntries(defaults.map((service) => [service.id, { rate: service.rate, enabled: true }]));
}
describe("dynamic service catalogue", () => {
  it("keeps existing built-in settings compatible", () => {
    const settings = settingMap();
    settings["wash-fold"] = { rate: 92.5, enabled: false };
    expect(validateServiceSettings(settings)).toBe(true);
    const merged = mergeServiceSettings(settings);
    expect(merged.find((service) => service.id === "wash-fold")).toMatchObject({ rate: 92.5, enabled: false });
  });
  it("accepts and returns a custom service", () => {
    const settings = settingMap();
    settings["sofa-cleaning"] = {
      rate: 499, enabled: true,
      service: { id: "sofa-cleaning", name: "Sofa Cleaning", unit: "piece", note: "Deep sofa cleaning", examples: "Sofas and cushions", photo: "", glyph: "" },
    };
    expect(validateServiceSettings(settings)).toBe(true);
    expect(mergeServiceSettings(settings).find((service) => service.id === "sofa-cleaning")).toMatchObject({
      name: "Sofa Cleaning", rate: 499, unit: "piece", enabled: true,
    });
  });
  it("keeps archived services out of active catalogues without deleting their record", () => {
    const settings = settingMap();
    settings["sofa-cleaning"] = {
      rate: 499, enabled: false, archived: true,
      service: { id: "sofa-cleaning", name: "Sofa Cleaning", unit: "piece", note: "Deep sofa cleaning", examples: "Sofas and cushions", photo: "", glyph: "" },
    };
    expect(validateServiceSettings(settings)).toBe(true);
    expect(mergeServiceSettings(settings).find((service) => service.id === "sofa-cleaning")).toMatchObject({ archived: true, enabled: false });
  });
  it("rejects malformed edited metadata for built-in services", () => {
    const settings = settingMap();
    settings["wash-fold"] = {
      rate: 85, enabled: true,
      service: { id: "wash-fold", name: "   ", unit: "kg", note: "Washed", examples: "Clothes", photo: "", glyph: "" },
    };
    expect(validateServiceSettings(settings)).toBe(false);
  });
  it("rejects duplicate service names and invalid units", () => {
    const duplicate = settingMap();
    duplicate["dry-clean"] = { rate: 149, enabled: true, service: { id: "dry-clean", name: "Wash & Fold", unit: "piece", note: "Delicate clothing", examples: "Shirts", photo: "", glyph: "" } };
    expect(validateServiceSettings(duplicate)).toBe(false);
    const invalid = settingMap();
    invalid["sofa-cleaning"] = { rate: 499, enabled: true, service: { id: "sofa-cleaning", name: "Sofa Cleaning", unit: "seat" as never, note: "Deep sofa cleaning", examples: "Sofas", photo: "", glyph: "" } };
    expect(validateServiceSettings(invalid)).toBe(false);
  });
});
