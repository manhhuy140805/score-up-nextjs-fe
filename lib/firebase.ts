// ============================================================
// Firebase Client SDK Configuration (No Backend needed)
// ============================================================
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getAnalytics, isSupported } from "firebase/analytics";

const firebaseConfig = {
  apiKey:
    process.env.FIREBASE_API_KEY ||
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSyDummyKeyForBuildVerification123456",
  authDomain:
    process.env.FIREBASE_AUTH_DOMAIN ||
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    "",
  projectId:
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    "",
  storageBucket:
    process.env.FIREBASE_STORAGE_BUCKET ||
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    "",
  messagingSenderId:
    process.env.FIREBASE_MESSAGING_SENDER_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ||
    "",
  appId:
    process.env.FIREBASE_APP_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    "",
  measurementId:
    process.env.FIREBASE_MEASUREMENT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID ||
    "",
};

// Initialize Firebase safely for SSR/Next.js
let app: ReturnType<typeof initializeApp>;
try {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
} catch {
  app = initializeApp(
    {
      apiKey: "AIzaSyDummyKeyForBuildVerification123456",
      projectId: "scoreup-build-fallback",
    },
    "build-fallback"
  );
}

let db: ReturnType<typeof getFirestore>;
try {
  db = getFirestore(app);
} catch {
  db = {} as ReturnType<typeof getFirestore>;
}

let auth: ReturnType<typeof getAuth>;
try {
  auth = getAuth(app);
} catch {
  auth = {} as ReturnType<typeof getAuth>;
}

// Initialize Analytics (chỉ chạy trên Client Browser trong môi trường production khi có measurementId)
let analytics: ReturnType<typeof getAnalytics> | null = null;
if (typeof window !== "undefined" && process.env.NODE_ENV === "production" && firebaseConfig.measurementId) {
  isSupported().then((supported) => {
    if (supported && app) {
      try {
        analytics = getAnalytics(app);
      } catch {
        // Analytics fallback
      }
    }
  });
}

export { app, db, auth, analytics };
