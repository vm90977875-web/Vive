import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocs,
  getDocFromServer,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  increment,
  onSnapshot,
  Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AdBannerRecord,
  AdMediaType,
  AdSlot,
  AnalyticsEventRecord,
  AnalyticsEventType,
  UserProfileRecord,
} from './analyticsHelpers';

export const ADMIN_EMAIL = 'vm90977875@gmail.com';
export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIRESTORE_DATABASE_ID = firebaseConfig.firestoreDatabaseId;

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;
export async function testFirestoreConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration: client is offline.');
    }
  }
}

export function toDateSafe(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Timestamp) return val.toDate();
  if (val instanceof Date) return val;
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate();
  }
  return null;
}

export async function signInWithGooglePopup(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function checkIsUserAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function syncUserSessionToFirestore(
  user: User,
  preferredLanguage: 'EN' | 'HI',
): Promise<void> {
  if (!user.emailVerified) return;
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        userId: user.uid,
        displayName: (user.displayName || 'Student').slice(0, 120),
        email: (user.email || '').slice(0, 180),
        photoUrl: (user.photoURL || '').slice(0, 1000),
        role: 'student',
        totalVisits: 1,
        totalExports: 0,
        preferredLanguage,
        lastActiveAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        totalVisits: increment(1),
        lastActiveAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function updateUserPreferredLanguage(
  user: User,
  preferredLanguage: 'EN' | 'HI',
): Promise<void> {
  if (!user.emailVerified) return;
  const userPath = `users/${user.uid}`;
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      displayName: (user.displayName || 'Student').slice(0, 120),
      photoUrl: (user.photoURL || '').slice(0, 1000),
      preferredLanguage,
      lastActiveAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function logWebAnalyticsEvent(params: {
  eventType: AnalyticsEventType;
  toolName: string;
  examPreset?: string;
  outputSizeKb?: number;
  incrementUserExport?: boolean;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !user.email) return;

  const eventsPath = 'analytics_events';
  try {
    const payload: Record<string, unknown> = {
      userId: user.uid,
      userEmail: user.email.slice(0, 180),
      eventType: params.eventType,
      toolName: params.toolName.slice(0, 100),
      platform: 'web',
      createdAt: serverTimestamp(),
    };
    if (params.examPreset) {
      payload.examPreset = params.examPreset.slice(0, 100);
    }
    if (typeof params.outputSizeKb === 'number' && Number.isFinite(params.outputSizeKb)) {
      payload.outputSizeKb = Math.max(0, Number(params.outputSizeKb.toFixed(1)));
    }
    await addDoc(collection(db, eventsPath), payload);

    if (params.incrementUserExport) {
      await updateDoc(doc(db, 'users', user.uid), {
        totalExports: increment(1),
        lastActiveAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, eventsPath);
  }
}

export function subscribeActiveAds(
  onData: (ads: AdBannerRecord[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const adsPath = 'ads';
  const q = query(collection(db, adsPath), where('active', '==', true), limit(30));

  return onSnapshot(
    q,
    (snapshot) => {
      const records: AdBannerRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title ?? ''),
          subtitle: data.subtitle ? String(data.subtitle) : undefined,
          slot: data.slot as AdSlot,
          mediaType: data.mediaType as AdMediaType,
          mediaUrl: String(data.mediaUrl ?? ''),
          targetUrl: data.targetUrl ? String(data.targetUrl) : undefined,
          ctaLabel: data.ctaLabel ? String(data.ctaLabel) : undefined,
          active: Boolean(data.active),
          priority: Number(data.priority ?? 0),
          clicks: Number(data.clicks ?? 0),
          impressions: Number(data.impressions ?? 0),
          createdAt: toDateSafe(data.createdAt),
          updatedAt: toDateSafe(data.updatedAt),
        };
      });
      onData(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, adsPath);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    },
  );
}

export async function recordAdImpression(adId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const path = `ads/${adId}`;
  try {
    await updateDoc(doc(db, 'ads', adId), {
      impressions: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function recordAdClick(ad: AdBannerRecord): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const path = `ads/${ad.id}`;
  try {
    await updateDoc(doc(db, 'ads', ad.id), {
      clicks: increment(1),
      updatedAt: serverTimestamp(),
    });
    await logWebAnalyticsEvent({
      eventType: 'ad_click',
      toolName: ad.title,
      examPreset: ad.slot,
      incrementUserExport: false,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------- Admin Queries & Mutations ----------------

export async function fetchAllUsersForAdmin(): Promise<UserProfileRecord[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), orderBy('lastActiveAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        userId: String(data.userId ?? d.id),
        displayName: String(data.displayName ?? 'Student'),
        email: String(data.email ?? ''),
        photoUrl: String(data.photoUrl ?? ''),
        role: data.role === 'admin' ? 'admin' : 'student',
        totalVisits: Number(data.totalVisits ?? 0),
        totalExports: Number(data.totalExports ?? 0),
        preferredLanguage: data.preferredLanguage === 'HI' ? 'HI' : 'EN',
        lastActiveAt: toDateSafe(data.lastActiveAt),
        createdAt: toDateSafe(data.createdAt),
        updatedAt: toDateSafe(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeRecentAnalyticsForAdmin(
  onData: (events: AnalyticsEventRecord[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'analytics_events';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(300));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: AnalyticsEventRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: String(data.userId ?? ''),
          userEmail: String(data.userEmail ?? ''),
          eventType: data.eventType as AnalyticsEventType,
          toolName: String(data.toolName ?? ''),
          examPreset: data.examPreset ? String(data.examPreset) : undefined,
          outputSizeKb:
            typeof data.outputSizeKb === 'number' ? data.outputSizeKb : undefined,
          platform: data.platform === 'android' ? 'android' : 'web',
          createdAt: toDateSafe(data.createdAt),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    },
  );
}

export function subscribeAllAdsForAdmin(
  onData: (ads: AdBannerRecord[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'ads';
  const q = query(collection(db, path), orderBy('priority', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const records: AdBannerRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title ?? ''),
          subtitle: data.subtitle ? String(data.subtitle) : undefined,
          slot: data.slot as AdSlot,
          mediaType: data.mediaType as AdMediaType,
          mediaUrl: String(data.mediaUrl ?? ''),
          targetUrl: data.targetUrl ? String(data.targetUrl) : undefined,
          ctaLabel: data.ctaLabel ? String(data.ctaLabel) : undefined,
          active: Boolean(data.active),
          priority: Number(data.priority ?? 0),
          clicks: Number(data.clicks ?? 0),
          impressions: Number(data.impressions ?? 0),
          createdAt: toDateSafe(data.createdAt),
          updatedAt: toDateSafe(data.updatedAt),
        };
      });
      onData(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    },
  );
}

export interface AdBannerInput {
  title: string;
  subtitle?: string;
  slot: AdSlot;
  mediaType: AdMediaType;
  mediaUrl: string;
  targetUrl?: string;
  ctaLabel?: string;
  active: boolean;
  priority: number;
}

export async function createAdBanner(input: AdBannerInput): Promise<string> {
  const path = 'ads';
  try {
    const payload: Record<string, unknown> = {
      title: input.title.trim().slice(0, 120),
      slot: input.slot,
      mediaType: input.mediaType,
      mediaUrl: input.mediaUrl.trim().slice(0, 1000),
      active: Boolean(input.active),
      priority: Math.max(0, Math.min(1000, Math.round(input.priority))),
      clicks: 0,
      impressions: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.subtitle?.trim()) {
      payload.subtitle = input.subtitle.trim().slice(0, 240);
    }
    if (input.targetUrl?.trim()) {
      payload.targetUrl = input.targetUrl.trim().slice(0, 1000);
    }
    if (input.ctaLabel?.trim()) {
      payload.ctaLabel = input.ctaLabel.trim().slice(0, 50);
    }
    const ref = await addDoc(collection(db, path), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAdBanner(adId: string, input: AdBannerInput): Promise<void> {
  const path = `ads/${adId}`;
  try {
    const payload: Record<string, unknown> = {
      title: input.title.trim().slice(0, 120),
      subtitle: input.subtitle?.trim().slice(0, 240) ?? '',
      slot: input.slot,
      mediaType: input.mediaType,
      mediaUrl: input.mediaUrl.trim().slice(0, 1000),
      targetUrl: input.targetUrl?.trim().slice(0, 1000) ?? '',
      ctaLabel: input.ctaLabel?.trim().slice(0, 50) ?? '',
      active: Boolean(input.active),
      priority: Math.max(0, Math.min(1000, Math.round(input.priority))),
      updatedAt: serverTimestamp(),
    };
    await updateDoc(doc(db, 'ads', adId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleAdActiveState(adId: string, active: boolean): Promise<void> {
  const path = `ads/${adId}`;
  try {
    await updateDoc(doc(db, 'ads', adId), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAdBanner(adId: string): Promise<void> {
  const path = `ads/${adId}`;
  try {
    await deleteDoc(doc(db, 'ads', adId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
