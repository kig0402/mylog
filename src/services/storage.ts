import { doc, onSnapshot, setDoc, Unsubscribe } from 'firebase/firestore';
import { MyLogData, SyncStatus } from '../types';
import { createEmptyData } from '../utils/sampleData';
import { getFirestoreDb, isFirebaseConfigured } from './firebase';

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
        // 기존 저장 데이터에는 이 플래그가 없으므로, 기본값(true)이 섞여 들어가지 않게 명시
        bookCategoryMigrated: parsed.settings?.bookCategoryMigrated === true,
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

function getUserStateDocRef(uid: string) {
  const db = getFirestoreDb();
  if (!db) return null;
  // 기존 앱(harutodo, lifestamp 등)과 동일한 haru_users/{uid} 하위 경로 사용
  return doc(db, 'haru_users', uid, 'mylog', 'state');
}

export async function saveData(data: MyLogData, uid?: string | null): Promise<void> {
  const stamped: MyLogData = {
    ...data,
    updatedAt: Date.now(),
  };
  saveLocalData(stamped);

  if (!uid) return;
  const ref = getUserStateDocRef(uid);
  if (!ref) return;

  try {
    await setDoc(ref, stripUndefined(stamped), { merge: false });
  } catch (err) {
    console.warn('[MyLog] Firestore 저장 대기/오류 (오프라인 큐 보관됨):', err);
  }
}

export function subscribeRemoteData(
  uid: string | null,
  onData: (remote: MyLogData) => void,
  onStatus: (status: SyncStatus) => void,
  onEmptyRemote?: () => void
): Unsubscribe | null {
  if (!isFirebaseConfigured() || !uid) {
    onStatus('local');
    return null;
  }

  const ref = getUserStateDocRef(uid);
  if (!ref) {
    onStatus('error');
    return null;
  }

  onStatus('connecting');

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
      } else if (!snapshot.metadata.fromCache && onEmptyRemote) {
        // 클라우드에 아직 mylog 문서가 없으면 현재 로컬 데이터를 초기 업로드
        onEmptyRemote();
      }
    },
    (err) => {
      console.error('[MyLog] Firestore 실시간 구독 오류:', err);
      onStatus(navigator.onLine ? 'error' : 'offline');
    }
  );
}
