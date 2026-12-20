import { doc, onSnapshot, setDoc, Unsubscribe } from 'firebase/firestore';
import { MyLogData, SyncStatus } from '../types';
import { createEmptyData } from '../utils/sampleData';
import { getFirestoreDb, getSyncDocId, isFirebaseConfigured } from './firebase';

const LOCAL_STORAGE_KEY = 'mylog_data_v1';

/** Firestore는 undefined 값을 허용하지 않으므로 재귀적으로 제거 */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        result[k] = stripUndefined(v);
      }
    }
    return result as T;
  }
  return value;
}

export function loadLocalData(): MyLogData {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return createEmptyData();
    const parsed = JSON.parse(raw) as Partial<MyLogData>;
    const base = createEmptyData();
    return {
      ...base,
      ...parsed,
      car: { ...base.car, ...(parsed.car || {}) },
      settings: {
        ...base.settings,
        ...(parsed.settings || {}),
        categories:
          parsed.settings?.categories && parsed.settings.categories.length > 0
            ? parsed.settings.categories
            : base.settings.categories,
      },
      items: Array.isArray(parsed.items) ? parsed.items : [],
      consumables: Array.isArray(parsed.consumables)
        ? parsed.consumables
        : base.consumables,
      fuelLogs: Array.isArray(parsed.fuelLogs) ? parsed.fuelLogs : [],
      maintenanceLogs: Array.isArray(parsed.maintenanceLogs)
        ? parsed.maintenanceLogs
        : [],
    };
  } catch {
    return createEmptyData();
  }
}

export function saveLocalData(data: MyLogData): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('[MyLog] LocalStorage 저장 오류:', err);
  }
}

export async function saveData(data: MyLogData): Promise<void> {
  const stamped: MyLogData = {
    ...data,
    updatedAt: Date.now(),
  };
  saveLocalData(stamped);

  const db = getFirestoreDb();
  if (!db) return;

  try {
    const ref = doc(db, 'mylog_workspaces', getSyncDocId());
    await setDoc(ref, stripUndefined(stamped), { merge: false });
  } catch (err) {
    console.warn('[MyLog] Firestore 저장 대기/오류 (오프라인 큐 보관됨):', err);
  }
}

export function subscribeRemoteData(
  onData: (remote: MyLogData) => void,
  onStatus: (status: SyncStatus) => void
): Unsubscribe | null {
  if (!isFirebaseConfigured()) {
    onStatus('local');
    return null;
  }

  const db = getFirestoreDb();
  if (!db) {
    onStatus('error');
    return null;
  }

  onStatus('connecting');
  const ref = doc(db, 'mylog_workspaces', getSyncDocId());

  return onSnapshot(
    ref,
    { includeMetadataChanges: true },
    (snapshot) => {
      if (snapshot.metadata.fromCache && !navigator.onLine) {
        onStatus('offline');
      } else {
        onStatus('synced');
      }

      if (snapshot.exists()) {
        const remote = snapshot.data() as MyLogData;
        if (remote && typeof remote === 'object' && Array.isArray(remote.items)) {
          saveLocalData(remote);
          onData(remote);
        }
      }
    },
    (err) => {
      console.error('[MyLog] Firestore 실시간 구독 오류:', err);
      onStatus(navigator.onLine ? 'error' : 'offline');
    }
  );
}
