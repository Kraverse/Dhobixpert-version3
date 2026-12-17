import "server-only";
import type { App } from "firebase-admin/app";
import type { Auth } from "firebase-admin/auth";
import type { Firestore } from "firebase-admin/firestore";

/**
 * One Firebase Admin app for the server. Set FIREBASE_SERVICE_ACCOUNT_JSON (the full key,
 * one line) in .env.local or Vercel. The key never reaches the browser and is never logged.
 * Returns null when it is not configured, so each feature can report "not connected".
 */
let appPromise: Promise<App | null> | undefined;

function getAdminApp(): Promise<App | null> {
  if (!appPromise) {
    appPromise = (async () => {
      const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
      // Vercel environment values can accidentally contain leading/trailing whitespace.
      // Firestore uses projectId in gRPC metadata, where whitespace is invalid.
      const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
      if (!raw || !projectId) return null;
      try {
        const { cert, getApps, initializeApp } = await import("firebase-admin/app");
        return getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(raw)), projectId });
      } catch {
        console.error("Firebase Admin could not start. Check FIREBASE_SERVICE_ACCOUNT_JSON.");
        return null;
      }
    })();
  }
  return appPromise;
}

export async function getAdminAuth(): Promise<Auth | null> {
  const app = await getAdminApp();
  if (!app) return null;
  const { getAuth } = await import("firebase-admin/auth");
  return getAuth(app);
}

export async function getAdminDb(): Promise<Firestore | null> {
  const app = await getAdminApp();
  if (!app) return null;
  const { getFirestore } = await import("firebase-admin/firestore");
  return getFirestore(app);
}
