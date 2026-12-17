export const PRODUCTION_FIREBASE_PROJECT_ID = "dhobixpert-aab61";

export type FirebaseProjectCheck =
  | { ok: true; projectId: string }
  | { ok: false; reason: "missing-project" | "project-mismatch" | "non-production-production-project" | "production-project-mismatch" };

/**
 * Fail closed when the public Firebase config and Admin service account disagree.
 * Vercel's system VERCEL_ENV prevents Preview deployments from touching production data.
 */
export function checkFirebaseProject(input: {
  vercelEnv?: string;
  publicProjectId?: string;
  serviceAccountProjectId?: string;
}): FirebaseProjectCheck {
  const projectId = input.publicProjectId?.trim();
  const serviceAccountProjectId = input.serviceAccountProjectId?.trim();
  if (!projectId || !serviceAccountProjectId) return { ok: false, reason: "missing-project" };
  if (projectId !== serviceAccountProjectId) return { ok: false, reason: "project-mismatch" };
  if (input.vercelEnv !== "production" && projectId === PRODUCTION_FIREBASE_PROJECT_ID) {
    return { ok: false, reason: "non-production-production-project" };
  }
  if (input.vercelEnv === "production" && projectId !== PRODUCTION_FIREBASE_PROJECT_ID) {
    return { ok: false, reason: "production-project-mismatch" };
  }
  return { ok: true, projectId };
}

/** Client-side booking writes must also refuse the production project outside Production. */
export function isBrowserFirebaseProjectAllowed(input: {
  vercelEnv?: string;
  publicProjectId?: string;
}): boolean {
  const projectId = input.publicProjectId?.trim();
  if (!projectId) return false;
  return !(input.vercelEnv === "production" && projectId !== PRODUCTION_FIREBASE_PROJECT_ID) && !(input.vercelEnv !== "production" && projectId === PRODUCTION_FIREBASE_PROJECT_ID);
}
