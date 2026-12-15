/**
 * Login with Google, through Firebase Authentication (free tier).
 * Needs the Firebase web config in environment variables (see .env.example).
 * Without it, the site reports "not connected" and never pretends to log anyone in.
 */
export type AuthResult = { ok: true; name: string | null } | { ok: false; reason: "not-connected" | "cancelled" | "failed" };

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const isAuthConfigured = () => Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);

export async function signInWithGoogle(): Promise<AuthResult> {
  if (!isAuthConfigured()) return { ok: false, reason: "not-connected" };
  try {
    const { initializeApp, getApps } = await import("firebase/app");
    const { getAuth, GoogleAuthProvider, signInWithPopup } = await import("firebase/auth");
    const app = getApps()[0] ?? initializeApp(config as Record<string, string>);
    const result = await signInWithPopup(getAuth(app), new GoogleAuthProvider());
    return { ok: true, name: result.user.displayName };
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
      return { ok: false, reason: "cancelled" };
    }
    return { ok: false, reason: "failed" };
  }
}
