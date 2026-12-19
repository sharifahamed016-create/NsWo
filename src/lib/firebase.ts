import { initializeApp } from 'firebase/app';

import { getAuth, initializeAuth, browserLocalPersistence, browserPopupRedirectResolver, GoogleAuthProvider } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentSingleTabManager, disableNetwork, enableNetwork, doc, getDocFromServer } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentSingleTabManager({ forceOwnership: true }) }) }, (firebaseConfig as any).firestoreDatabaseId);
const getAuthInstance = () => {
  if (typeof window === 'undefined') return getAuth(app);
  const win = window as any;
  if (win.__firebase_auth_instance) return win.__firebase_auth_instance;
  try { win.__firebase_auth_instance = initializeAuth(app, { persistence: browserLocalPersistence, popupRedirectResolver: browserPopupRedirectResolver }); }
  catch (e) { win.__firebase_auth_instance = getAuth(app); }
  return win.__firebase_auth_instance;
};
export const auth = getAuthInstance();
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('https://www.googleapis.com/auth/spreadsheets.readonly');
export const storage = getStorage(app);
export enum OperationType { CREATE = 'create', UPDATE = 'update', DELETE = 'delete', LIST = 'list', GET = 'get', WRITE = 'write' }
export interface FirestoreErrorInfo { error: string; operationType: OperationType; path: string | null; authInfo: any }
export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = { error: error instanceof Error ? error.message : String(error), authInfo: { userId: auth.currentUser?.uid, email: auth.currentUser?.email }, operationType, path };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
const QUOTA_KEY = 'nswo_is_quota_exceeded';const QUOTA_TTL_MS = 30 * 60 * 1000;
function quotaLocked(): boolean {
  const raw = localStorage.getItem(QUOTA_KEY);
  if (!raw) return false;
  const ts = Number(raw);
  const expired = !ts || Date.now() - ts > QUOTA_TTL_MS;
  if (expired) localStorage.removeItem(QUOTA_KEY);
  return !expired;
}
if (typeof window !== 'undefined' && quotaLocked()) {
  disableNetwork(db).catch(() => {});
  setTimeout(() => { localStorage.removeItem(QUOTA_KEY); enableNetwork(db).catch(() => {}); }, QUOTA_TTL_MS);
}
async function testConnection() {
  if (quotaLocked()) return;
  try {
    await getDocFromServer(doc(db, 'settings', 'orgProfile'));
    localStorage.removeItem(QUOTA_KEY);
  } catch (error: any) {
    if (error && error.code === 'resource-exhausted') {
      localStorage.setItem(QUOTA_KEY, String(Date.now()));
      disableNetwork(db).catch(() => {});
    } else {
      console.warn('[Firebase] Connection test note:', error && (error.code || error.message));
    }
  }
}
testConnection();
