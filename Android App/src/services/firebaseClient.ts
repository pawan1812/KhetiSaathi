import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getDatabase, type Database } from "firebase/database";

/**
 * Public client-side Firebase configuration via Expo public environment variables.
 * Never store Admin SDK private keys or server secrets in the mobile bundle.
 */
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "khetisaathi-a7e6c",
  databaseURL:
    process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL ||
    "https://khetisaathi-a7e6c-default-rtdb.firebaseio.com",
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || "",
};

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;
let firebaseRtdb: Database | null = null;

export function isFirebaseConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
}

export function getFirebaseClient(): {
  app: FirebaseApp | null;
  auth: Auth | null;
  rtdb: Database | null;
} {
  if (!isFirebaseConfigured()) {
    return { app: null, auth: null, rtdb: null };
  }
  try {
    firebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    firebaseAuth = getAuth(firebaseApp);
    firebaseRtdb = getDatabase(firebaseApp);
  } catch (err) {
    console.warn("[FirebaseClient] Init warning:", err);
  }
  return { app: firebaseApp, auth: firebaseAuth, rtdb: firebaseRtdb };
}
