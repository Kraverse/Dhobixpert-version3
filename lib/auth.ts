/**
 * Browser side of Google sign-in, through Firebase Authentication (free tier).
 * Firebase only proves who the person is. The server turns the ID token into a
 * secure session cookie (see app/api/auth/session). Nothing here grants access.
 */
export type AuthResult =
  | { ok: true; idToken: string; name: string | null }
  | { ok: false; reason: "not-connected" | "cancelled" | "failed" };

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const isAuthConfigured = () => Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);

async function clientApp() {
  const { initializeApp, getApps } = await import("firebase/app");
  return getApps()[0] ?? initializeApp(config as Record<string, string>);
}

/** Opens the Google popup and returns a fresh ID token for the server to verify. */
export async function signInWithGoogle(): Promise<AuthResult> {
  if (!isAuthConfigured()) return { ok: false, reason: "not-connected" };
  try {
    const { getAuth, GoogleAuthProvider, signInWithPopup } = await import("firebase/auth");
    const result = await signInWithPopup(getAuth(await clientApp()), new GoogleAuthProvider());
    const idToken = await result.user.getIdToken();
    return { ok: true, idToken, name: result.user.displayName };
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
      return { ok: false, reason: "cancelled" };
    }
    return { ok: false, reason: "failed" };
  }
}

/** Signs out of the Firebase client. The server session is cleared separately. */
export async function signOutFirebase(): Promise<void> {
  if (!isAuthConfigured()) return;
  try {
    const { getAuth, signOut } = await import("firebase/auth");
    await signOut(getAuth(await clientApp()));
  } catch {
    // Ignore: the server cookie is the real session, and it is cleared next.
  }
}
