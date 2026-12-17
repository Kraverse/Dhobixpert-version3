/**
 * Shared Firebase web settings for the customer booking database.
 * Authentication is handled by Supabase; Firestore remains the booking store.
 * Preview builds refuse the production project so test pages cannot write live bookings.
 */
import { isBrowserFirebaseProjectAllowed } from "./firebase-project-guard";

const publicProjectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
const appEnvironment = process.env.NEXT_PUBLIC_DHOBIX_APP_ENV;

export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: isBrowserFirebaseProjectAllowed({
    vercelEnv: appEnvironment,
    publicProjectId,
  }) ? publicProjectId : undefined,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = () =>
  Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId);
