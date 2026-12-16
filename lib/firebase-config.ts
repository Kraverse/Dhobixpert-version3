/**
 * Environment variables the Firebase Admin SDK needs on the server. Pure: no server-only import,
 * so it can be tested. Returns variable NAMES only, never values, so it is safe to log.
 */
export const FIREBASE_REQUIRED_ENV = ["FIREBASE_SERVICE_ACCOUNT_JSON", "NEXT_PUBLIC_FIREBASE_PROJECT_ID"] as const;

export function firebaseEnvProblems(env: Record<string, string | undefined>): string[] {
  return FIREBASE_REQUIRED_ENV.filter((name) => !env[name]?.trim());
}
