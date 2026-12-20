import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  Firestore,
  initializeFirestore,
  getFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || '',
};

export function isFirebaseConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
}

export function getFirebaseProjectId(): string {
  return firebaseConfig.projectId || '';
}

export function getSyncDocId(): string {
  return import.meta.env.VITE_FIREBASE_SYNC_DOC_ID?.trim() || 'default';
}

let cachedDb: Firestore | null = null;

export function getFirestoreDb(): Firestore | null {
  if (!isFirebaseConfigured()) return null;
  if (cachedDb) return cachedDb;

  try {
    let app: FirebaseApp;
    if (getApps().length === 0) {
      app = initializeApp(firebaseConfig);
      cachedDb = initializeFirestore(app, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      });
    } else {
      app = getApps()[0];
      cachedDb = getFirestore(app);
    }
    return cachedDb;
  } catch (err) {
    console.warn('[MyLog] Firestore 오프라인 캐시 초기화 폴백:', err);
    try {
      const app = getApps()[0] ?? initializeApp(firebaseConfig);
      cachedDb = getFirestore(app);
      return cachedDb;
    } catch {
      return null;
    }
  }
}
