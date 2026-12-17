import "server-only";
import type { App } from "firebase-admin/app";
import type { Auth } from "firebase-admin/auth";
import type { Firestore } from "firebase-admin/firestore";
import { checkFirebaseProject } from "./firebase-project-guard";

/**
 * One Firebase Admin app for the server. The service-account key never reaches the browser
 * and is never logged. Preview is blocked from using the production Firestore project.
 */
let appPromise: Promise<App | null> | undefined;

function getAdminApp(): Promise<App | null> {
  if (!appPromise) {
    appPromise = (async () => {
      const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
      const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
      if (!raw || !projectId) return null;

      try {
        const serviceAccount = JSON.parse(raw) as { project_id?: unknown };
        const serviceAccountProjectId = typeof serviceAccount.project_id === "string"
          ? serviceAccount.project_id
          : undefined;
        const check = checkFirebaseProject({
          vercelEnv: process.env.VERCEL_ENV,
          publicProjectId: projectId,
          serviceAccountProjectId,
        });
        if (!check.ok) {
          console.error("Firebase Admin blocked by project safety check:", check.reason);
          return null;
        }

        const { cert, getApps, initializeApp } = await import("firebase-admin/app");
        const existing = getApps()[0];
        if (existing) {
          const existingProjectId = existing.options.projectId;
          if (existingProjectId && existingProjectId !== check.projectId) {
            console.error("Firebase Admin blocked: existing app project mismatch.");
            return null;
          }
          return existing;
        }
        return initializeApp({ credential: cert(serviceAccount as Parameters<typeof cert>[0]), projectId: check.projectId });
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
