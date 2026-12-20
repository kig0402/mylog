import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  Auth,
  User,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  Unsubscribe as AuthUnsubscribe,
} from 'firebase/auth';
import {
  Firestore,
  initializeFirestore,
  getFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';

// 기존 앱(하루투두·라이프스탬프·드라이브로그·산책로그)과 동일한 Firebase 프로젝트 연동
const firebaseConfig = {
  apiKey: 'AIzaSyC2NldXqWXiAXWoekIJBFnNuxy6LJVm_xo',
  authDomain: 'harutodo-bf5c7.firebaseapp.com',
  projectId: 'harutodo-bf5c7',
  storageBucket: 'harutodo-bf5c7.firebasestorage.app',
  messagingSenderId: '638228683055',
  appId: '1:638228683055:web:67a7b6f007a54d86d7e9da',
};

export function isFirebaseConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
}

export function getFirebaseProjectId(): string {
  return firebaseConfig.projectId;
}

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;
let cachedAuth: Auth | null = null;

function ensureApp(): FirebaseApp {
  if (cachedApp) return cachedApp;
  if (getApps().length === 0) {
    cachedApp = initializeApp(firebaseConfig);
  } else {
    cachedApp = getApps()[0];
  }
  return cachedApp;
}

export function getFirestoreDb(): Firestore | null {
  if (!isFirebaseConfigured()) return null;
  if (cachedDb) return cachedDb;

  try {
    const isFresh = getApps().length === 0;
    const app = ensureApp();
    if (isFresh) {
      cachedDb = initializeFirestore(app, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      });
    } else {
      cachedDb = getFirestore(app);
    }
    return cachedDb;
  } catch (err) {
    console.warn('[MyLog] Firestore 오프라인 캐시 초기화 폴백:', err);
    try {
      const app = ensureApp();
      cachedDb = getFirestore(app);
      return cachedDb;
    } catch {
      return null;
    }
  }
}

export function getFirebaseAuth(): Auth | null {
  if (!isFirebaseConfigured()) return null;
  if (cachedAuth) return cachedAuth;
  try {
    const app = ensureApp();
    cachedAuth = getAuth(app);
    return cachedAuth;
  } catch {
    return null;
  }
}

export function subscribeAuth(
  callback: (user: User | null) => void
): AuthUnsubscribe | null {
  const auth = getFirebaseAuth();
  if (!auth) {
    callback(null);
    return null;
  }
  return onAuthStateChanged(auth, callback);
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) throw new Error('Firebase 인증을 초기화할 수 없습니다.');
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function registerWithEmail(email: string, password: string): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) throw new Error('Firebase 인증을 초기화할 수 없습니다.');
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function logoutFirebase(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  await signOut(auth);
}
