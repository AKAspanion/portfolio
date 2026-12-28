import { initializeApp, type FirebaseApp } from 'firebase/app';

let app: FirebaseApp | undefined;

// Read when it's needed, never while loading: src/posts.ts also runs in the
// Cloud Function, where Node has no import.meta.env.
const config = () => ({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
});

/** Whether the build was given the blog's Firebase project. */
export function blogConfigured(): boolean {
  return Object.values(config()).every(Boolean);
}

/** The Firebase app, made on first use. */
export function firebaseApp(): FirebaseApp {
  if (!blogConfigured()) throw new Error('blog-not-configured');
  app ??= initializeApp(config());
  return app;
}
