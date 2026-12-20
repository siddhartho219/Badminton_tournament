import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from "firebase/firestore";

// NEXT_PUBLIC_* must be referenced statically so Next.js can inline them.
const cfg = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

/** When false the app runs in "local mode": data lives in this browser only. */
export const isFirebaseConfigured = Boolean(cfg.apiKey && cfg.projectId && cfg.appId);

let cached: { app: FirebaseApp; db: Firestore } | null = null;

/** Browser-only. Call from effects/handlers, never during render. */
export function getFirebase() {
  if (!isFirebaseConfigured) return null;
  if (cached) return cached;
  const app = getApps().length ? getApp() : initializeApp(cfg);
  let db: Firestore;
  try {
    // Cache data on the device so the page still opens on bad court wifi.
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch {
    db = getFirestore(app);
  }
  cached = { app, db };
  return cached;
}
