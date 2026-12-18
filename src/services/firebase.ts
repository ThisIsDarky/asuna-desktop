import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';
import {
  getAuth,
  signInAnonymously,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  linkWithCredential,
  signOut,
  onAuthStateChanged,
  type Auth,
  type User,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

/**
 * Verifica si el usuario ya configuró sus credenciales de Firebase en .env
 */
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

    // Configuración Offline-First en Firebase v10+:
    // persistentLocalCache + persistentMultipleTabManager permite que tanto la ventana
    // principal de Electron como las Sticky Notes secundarias lean y escriban en IndexedDB
    // de manera instantánea sin bloquearse entre pestañas/ventanas.
    try {
      db = initializeFirestore(app, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      });
    } catch {
      db = getFirestore(app);
    }

    auth = getAuth(app);
  } catch (error) {
    console.warn('[Asuna Cardinal] Error al inicializar Firebase, usando caché local:', error);
  }
}

export { app, db, auth };

/**
 * Inicia sesión anónima automáticamente para desarrollo inicial si no hay sesión activa
 */
export async function ensureAnonymousSession(): Promise<User | null> {
  if (!auth) return null;
  if (auth.currentUser) return auth.currentUser;
  try {
    const credential = await signInAnonymously(auth);
    return credential.user;
  } catch (error) {
    console.warn('[Asuna Auth] No se pudo iniciar sesión anónima:', error);
    return null;
  }
}

/**
 * Si el usuario actual es Anónimo, vincula su cuenta a Correo/Contraseña con linkWithCredential
 * conservando intacto su UID y todos sus eventos/notas en Firestore.
 * Si no hay sesión previa, crea una cuenta nueva normalmente.
 */
export async function registerOrLinkAccount(
  email: string,
  password: string
): Promise<{ user: User; linkedFromAnonymous: boolean }> {
  if (!auth) {
    throw new Error('Firebase Auth no está configurado.');
  }
  if (auth.currentUser && auth.currentUser.isAnonymous) {
    const credential = EmailAuthProvider.credential(email, password);
    const result = await linkWithCredential(auth.currentUser, credential);
    return { user: result.user, linkedFromAnonymous: true };
  }
  const result = await createUserWithEmailAndPassword(auth, email, password);
  return { user: result.user, linkedFromAnonymous: false };
}

export {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  linkWithCredential,
  signOut,
  onAuthStateChanged,
};
export type { User };
