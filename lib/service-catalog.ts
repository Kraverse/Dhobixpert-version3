import "server-only";
import { getAdminDb } from "./firebase-admin";
import { defaultServiceCatalog, mergeServiceSettings, validateServiceSettings, type ManagedService, type ServiceSetting } from "./service-catalog-core";

const CONFIG_COLLECTION = "siteConfig";
const CONFIG_DOCUMENT = "serviceCatalog";
export type ServiceCatalogResult = { kind: "ok"; services: ManagedService[] } | { kind: "not-connected" } | { kind: "failed" };

export async function getManagedServiceCatalog(): Promise<ServiceCatalogResult> {
  try {
    const db = await getAdminDb();
    if (!db) return { kind: "not-connected" };
    const snap = await db.collection(CONFIG_COLLECTION).doc(CONFIG_DOCUMENT).get();
    return { kind: "ok", services: mergeServiceSettings(snap.data()?.services) };
  } catch (error) {
    console.error("Service catalogue read failed", error);
    return { kind: "failed" };
  }
}
export async function getPublicServiceCatalog(): Promise<ManagedService[]> {
  try {
    const db = await getAdminDb();
    if (!db) return defaultServiceCatalog();
    const snap = await db.collection(CONFIG_COLLECTION).doc(CONFIG_DOCUMENT).get();
    return mergeServiceSettings(snap.data()?.services);
  } catch {
    console.error("Public service catalogue read failed");
    return defaultServiceCatalog();
  }
}
export async function saveManagedServiceCatalog(settings: Record<string, ServiceSetting>, updatedBy: string) {
  const db = await getAdminDb();
  if (!db) return { kind: "not-connected" as const };
  try {
    const ref = db.collection(CONFIG_COLLECTION).doc(CONFIG_DOCUMENT);
    const batch = db.batch();
    const now = new Date();
    batch.set(ref, { services: settings, updatedAt: now, updatedBy }, { merge: true });
    batch.create(ref.collection("history").doc(), { services: settings, updatedAt: now, updatedBy });
    await batch.commit();
    return { kind: "ok" as const };
  } catch (error) {
    console.error("Service catalogue save failed", error);
    return { kind: "failed" as const };
  }
}
export async function getBookingServiceCatalog(): Promise<ServiceCatalogResult> {
  try {
    const db = await getAdminDb();
    if (!db) return { kind: "not-connected" };
    const snap = await db.collection(CONFIG_COLLECTION).doc(CONFIG_DOCUMENT).get();
    const settings = snap.data()?.services;
    if (!snap.exists || !validateServiceSettings(settings)) return { kind: "failed" };
    return { kind: "ok", services: mergeServiceSettings(settings) };
  } catch (error) {
    console.error("Booking service catalogue read failed", error);
    return { kind: "failed" };
  }
}
