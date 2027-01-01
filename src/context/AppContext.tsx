import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { User } from 'firebase/auth';
import {
  AppSettings,
  CarConsumable,
  CarProfile,
  FuelLog,
  MaintenanceLog,
  MyLogData,
  MyLogItem,
  SyncStatus,
  TimelineEntry,
} from '../types';
import {
  loginWithEmail,
  logoutFirebase,
  registerWithEmail,
  subscribeAuth,
} from '../services/firebase';
import {
  loadLocalData,
  saveData,
  subscribeRemoteData,
} from '../services/storage';
import {
  BOOK_CATEGORY,
  createEmptyData,
  createSampleData,
} from '../utils/sampleData';
import {
  advanceBillingDate,
  todayISO,
  uid,
} from '../utils/format';
import {
  requestNotificationPermission,
  syncLocalNotifications,
} from '../utils/notifications';
import {
  AUTO_BACKUP_TOAST,
  BACKUP_PATH,
  BACKUP_FILENAME,
  getLastAutoBackupAt,
  getLastAutoBackupMonth,
  hasBackupContent,
  hasNativeBackupBridge,
  isAutoBackupEnabled,
  markAutoBackupDone,
  seoulYearMonth,
  triggerWebBackupDownload,
  writeNativeBackup,
} from '../services/backup';

interface AppContextValue {
  data: MyLogData;
  syncStatus: SyncStatus;
  user: User | null;
  authLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  toast: string | null;
  showToast: (msg: string) => void;

  // Inventory actions
  upsertItem: (item: MyLogItem) => void;
  deleteItem: (id: string) => void;
  addTimelineEntry: (
    itemId: string,
    entry: Omit<TimelineEntry, 'id' | 'createdAt'>
  ) => void;
  updateTimelineEntry: (
    itemId: string,
    entryId: string,
    updates: Partial<Pick<TimelineEntry, 'date' | 'type' | 'content'>>
  ) => void;
  deleteTimelineEntry: (itemId: string, entryId: string) => void;
  markPenCleaned: (itemId: string) => void;
  changePenInk: (itemId: string, inkName: string, inkColorTag: string) => void;
  confirmSubscriptionPayment: (itemId: string) => void;
  archiveItem: (itemId: string, archivedDate?: string, note?: string) => void;
  reactivateItem: (itemId: string) => void;

  // Car actions
  updateCarProfile: (
    patch: Partial<CarProfile>,
    syncUnreplacedConsumables?: boolean
  ) => void;
  upsertConsumable: (c: CarConsumable) => void;
  deleteConsumable: (id: string) => void;
  replaceConsumableNow: (consumableId: string) => void;
  upsertFuelLog: (log: FuelLog) => void;
  deleteFuelLog: (id: string) => void;
  upsertMaintenanceLog: (log: MaintenanceLog, syncConsumableNames?: string[]) => void;
  deleteMaintenanceLog: (id: string) => void;

  // Settings & Backup
  updateSettings: (patch: Partial<AppSettings>) => void;
  addCategory: (name: string) => void;
  moveCategory: (name: string, delta: -1 | 1) => void;
  renameCategory: (oldName: string, newName: string) => void;
  deleteCategory: (name: string) => void;
  loadSampleData: () => void;
  resetAllData: () => void;
  exportBackupJson: () => void;
  importBackupJson: (jsonText: string) => { ok: boolean; error?: string };
  /** 최근 자동 백업 기록 (localStorage, Asia/Seoul 월 기준) */
  lastAutoBackup: { month: string; at: string };
  /** [지금 JSON 덮어쓰기 백업] 수동 1탭 백업 — 브리지 없으면 일반 다운로드로 폴백 */
  runManualBackup: () => Promise<boolean>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [data, setData] = useState<MyLogData>(() => loadLocalData());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastLocalWriteRef = useRef<number>(0);
  const userRef = useRef<User | null>(null);
  const dataRef = useRef<MyLogData>(data);
  const autoBackupBusyRef = useRef(false);
  const [lastAutoBackup, setLastAutoBackup] = useState<{ month: string; at: string }>(() => ({
    month: getLastAutoBackupMonth(),
    at: getLastAutoBackupAt(),
  }));

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  const commit = useCallback((updater: (prev: MyLogData) => MyLogData) => {
    setData((prev) => {
      const next = {
        ...updater(prev),
        updatedAt: Date.now(),
      };
      lastLocalWriteRef.current = next.updatedAt;
      void saveData(next, userRef.current?.uid ?? null);
      return next;
    });
  }, []);

  // Firebase Auth 상태 구독 (기존 하루투두 계정 공유)
  useEffect(() => {
    const unsub = subscribeAuth((u) => {
      setUser(u);
      setAuthLoading(false);
    });
    return () => {
      if (unsub) unsub();
    };
  }, []);

  // 로그인된 사용자의 haru_users/{uid}/mylog/state 실시간 구독
  useEffect(() => {
    const uid = user?.uid ?? null;
    const unsub = subscribeRemoteData(
      uid,
      (remote) => {
        if (remote.updatedAt && remote.updatedAt >= lastLocalWriteRef.current) {
          setData(remote);
        }
      },
      (status) => setSyncStatus(status),
      () => {
        if (uid) {
          void saveData(dataRef.current, uid);
        }
      }
    );

    const handleOnline = () => {
      if (uid) setSyncStatus('synced');
    };
    const handleOffline = () => {
      if (uid) setSyncStatus('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      if (unsub) unsub();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [user?.uid]);

  /* ---------- 매월 1일 자동 백업 (Download/MyLog/mylog-latest-backup.json 덮어쓰기) ----------
     조건: 로그인/초기 데이터 로드 완료 + 실제 자산·구독·기록 1건 이상 + 자동 백업 스위치 ON +
           Asia/Seoul 기준 이번 달(YYYY-MM) 아직 미실행 + Android 네이티브 브리지 연결.
     성공했을 때만 lastAutoBackupMonth = YYYY-MM 을 저장해 같은 달 중복 실행을 막는다. */
  const maybeRunAutoBackup = useCallback(async (): Promise<boolean> => {
    if (authLoading || autoBackupBusyRef.current) return false;
    // Firestore 구독이 연결 중이거나, 로그인 직후 원격 구독 상태가 붙기 전이면 데이터 로드 완료를 기다린다.
    if (syncStatus === 'connecting') return false;
    if (user && syncStatus === 'local') return false;
    const d = dataRef.current;
    if (!isAutoBackupEnabled(d)) return false;
    if (!hasBackupContent(d)) return false; // 빈 데이터 덮어쓰기 방지
    if (!hasNativeBackupBridge()) return false; // 웹 브라우저에서는 자동 백업 생략(수동 버튼만 폴백)
    const ym = seoulYearMonth();
    if (getLastAutoBackupMonth() === ym) return false; // 이번 달 이미 완료
    autoBackupBusyRef.current = true;
    try {
      const ok = await writeNativeBackup(d);
      if (!ok) return false;
      const iso = new Date().toISOString();
      markAutoBackupDone(ym, iso);
      setLastAutoBackup({ month: ym, at: iso });
      showToast(AUTO_BACKUP_TOAST);
      return true;
    } finally {
      autoBackupBusyRef.current = false;
    }
  }, [authLoading, syncStatus, user, showToast]);

  // 앱 실행 · 데이터 로드 완료 · 동기화 완료 시 자동 백업 확인
  useEffect(() => {
    void maybeRunAutoBackup();
  }, [maybeRunAutoBackup, data]);

  // 포그라운드 복귀(탭 활성화 · 앱 상태 활성) 시 자동 백업 확인
  useEffect(() => {
    const onForeground = () => {
      if (document.visibilityState === 'visible') void maybeRunAutoBackup();
    };
    document.addEventListener('visibilitychange', onForeground);
    window.addEventListener('focus', onForeground);
    let appListener: { remove: () => void } | null = null;
    let cancelled = false;
    if (Capacitor.isNativePlatform()) {
      void CapacitorApp.addListener('appStateChange', (state) => {
        if (state.isActive) void maybeRunAutoBackup();
      })
        .then((handle) => {
          if (cancelled) handle.remove();
          else appListener = handle;
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onForeground);
      window.removeEventListener('focus', onForeground);
      if (appListener) {
        try {
          appListener.remove();
        } catch {
          // ignore
        }
      }
    };
  }, [maybeRunAutoBackup]);

  const login = useCallback(
    async (email: string, password: string) => {
      await loginWithEmail(email, password);
      showToast('Firebase 계정에 로그인되었습니다.');
    },
    [showToast]
  );

  const register = useCallback(
    async (email: string, password: string) => {
      await registerWithEmail(email, password);
      showToast('Firebase 계정이 생성되었습니다.');
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    await logoutFirebase();
    setSyncStatus('local');
    showToast('로그아웃되었습니다. (로컬 저장 모드)');
  }, [showToast]);

  // 테마(시스템 / 주간 / 다크) 적용
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const isDark =
        data.settings.theme === 'dark' ||
        (data.settings.theme === 'system' && media.matches);
      root.classList.toggle('dark', isDark);

      if (Capacitor.isNativePlatform()) {
        void StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
        void StatusBar.setBackgroundColor({
          color: isDark ? '#0B0D11' : '#FFFFFF',
        }).catch(() => {});
        void StatusBar.setStyle({
          style: isDark ? Style.Dark : Style.Light,
        }).catch(() => {});
      }

      const themeMetas = document.querySelectorAll('meta[name="theme-color"]');
      themeMetas.forEach((meta) => {
        meta.setAttribute('content', isDark ? '#0B0D11' : '#FFFFFF');
      });
    };

    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [data.settings.theme]);

  // 글자 크기(fontScale) 적용
  useEffect(() => {
    const scale = data.settings.fontScale || 'md';
    const px = scale === 'sm' ? '14.5px' : scale === 'lg' ? '17.5px' : '16px';
    document.documentElement.style.fontSize = px;
  }, [data.settings.fontScale]);

  // 기존 저장된 카테고리 순서 자동 정리 ('시계' 앞으로, '기타' 맨 마지막)
  useEffect(() => {
    const MIGRATION_KEY = 'mylog_cat_order_v1';
    if (localStorage.getItem(MIGRATION_KEY)) return;
    const cats = data.settings.categories;
    if (!cats || cats.length === 0) return;

    const hasClock = cats.includes('시계');
    const hasEtc = cats.includes('기타');
    const etcIdx = cats.indexOf('기타');
    const clockIdx = cats.indexOf('시계');

    const needsEtcFix = hasEtc && etcIdx !== cats.length - 1;
    const needsClockFix = hasClock && clockIdx > 1;

    if (needsEtcFix || needsClockFix) {
      let next = cats.filter((c) => c !== '기타');
      if (hasClock) {
        next = next.filter((c) => c !== '시계');
        const penIdx = next.indexOf('만년필');
        const insertAt = penIdx >= 0 ? penIdx + 1 : 0;
        next.splice(insertAt, 0, '시계');
      }
      if (hasEtc) {
        next.push('기타');
      }
      localStorage.setItem(MIGRATION_KEY, '1');
      commit((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          categories: next,
        },
      }));
    } else {
      localStorage.setItem(MIGRATION_KEY, '1');
    }
  }, [data.settings.categories, commit]);

  // '도서' 카테고리 1회성 마이그레이션 (기존 저장 데이터에 없으면 '기타' 앞에 추가)
  // 로그인 동기화가 끝난 뒤에 실행해, 최신 원격 데이터를 오래된 로컬 데이터로 덮어쓰지 않게 한다.
  // 완료 플래그를 settings에 남겨 두어, 사용자가 나중에 '도서'를 직접 삭제해도 다시 생기지 않는다.
  useEffect(() => {
    if (authLoading || syncStatus === 'connecting') return;
    if (data.settings.bookCategoryMigrated) return;

    commit((prev) => {
      if (prev.settings.bookCategoryMigrated) return prev;
      const cats = prev.settings.categories ?? [];
      let nextCats = cats;
      if (!cats.includes(BOOK_CATEGORY)) {
        nextCats = [...cats];
        const etcIdx = nextCats.indexOf('기타');
        if (etcIdx >= 0) {
          nextCats.splice(etcIdx, 0, BOOK_CATEGORY);
        } else {
          nextCats.push(BOOK_CATEGORY);
        }
      }
      return {
        ...prev,
        settings: {
          ...prev.settings,
          categories: nextCats,
          bookCategoryMigrated: true,
        },
      };
    });
  }, [authLoading, syncStatus, data.settings.bookCategoryMigrated, commit]);

  // 로컬 알림 동기화
  useEffect(() => {
    void syncLocalNotifications(data);
  }, [data.items, data.consumables, data.car.odometer, data.settings.notificationsEnabled]);

  // Inventory Actions
  const upsertItem = useCallback(
    (item: MyLogItem) => {
      commit((prev) => {
        const exists = prev.items.some((i) => i.id === item.id);
        const items = exists
          ? prev.items.map((i) => (i.id === item.id ? item : i))
          : [item, ...prev.items];
        return { ...prev, items };
      });
    },
    [commit]
  );

  const deleteItem = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        items: prev.items.filter((i) => i.id !== id),
      }));
      showToast('항목이 삭제되었습니다.');
    },
    [commit, showToast]
  );

  const addTimelineEntry = useCallback(
    (itemId: string, entry: Omit<TimelineEntry, 'id' | 'createdAt'>) => {
      const newEntry: TimelineEntry = {
        ...entry,
        id: uid('tl'),
        createdAt: Date.now(),
      };
      commit((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === itemId
            ? {
                ...item,
                timeline: [newEntry, ...item.timeline],
                updatedAt: Date.now(),
              }
            : item
        ),
      }));
    },
    [commit]
  );

  const updateTimelineEntry = useCallback(
    (
      itemId: string,
      entryId: string,
      updates: Partial<Pick<TimelineEntry, 'date' | 'type' | 'content'>>
    ) => {
      const patch: Partial<Pick<TimelineEntry, 'date' | 'type' | 'content'>> = {};
      if (updates.date !== undefined) patch.date = updates.date;
      if (updates.type !== undefined) patch.type = updates.type;
      if (updates.content !== undefined) patch.content = updates.content;
      if (Object.keys(patch).length === 0) return;
      commit((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === itemId
            ? {
                ...item,
                timeline: item.timeline.map((t) =>
                  t.id === entryId ? { ...t, ...patch } : t
                ),
                updatedAt: Date.now(),
              }
            : item
        ),
      }));
    },
    [commit]
  );

  const deleteTimelineEntry = useCallback(
    (itemId: string, entryId: string) => {
      commit((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === itemId
            ? {
                ...item,
                timeline: item.timeline.filter((t) => t.id !== entryId),
                updatedAt: Date.now(),
              }
            : item
        ),
      }));
    },
    [commit]
  );

  const markPenCleaned = useCallback(
    (itemId: string) => {
      const today = todayISO();
      commit((prev) => ({
        ...prev,
        items: prev.items.map((item) => {
          if (item.id !== itemId || !item.fountainPen) return item;
          const entry: TimelineEntry = {
            id: uid('tl'),
            date: today,
            type: 'cleaning',
            content: '만년필 세척 완료',
            createdAt: Date.now(),
          };
          return {
            ...item,
            fountainPen: {
              ...item.fountainPen,
              lastCleanedDate: today,
            },
            timeline: [entry, ...item.timeline],
            updatedAt: Date.now(),
          };
        }),
      }));
      showToast('세척 완료로 기록되었습니다.');
    },
    [commit, showToast]
  );

  const changePenInk = useCallback(
    (itemId: string, inkName: string, inkColorTag: string) => {
      const today = todayISO();
      commit((prev) => ({
        ...prev,
        items: prev.items.map((item) => {
          if (item.id !== itemId || !item.fountainPen) return item;
          const entry: TimelineEntry = {
            id: uid('tl'),
            date: today,
            type: 'ink',
            content: `잉크 교체: ${inkName || '미지정'}`,
            createdAt: Date.now(),
          };
          return {
            ...item,
            fountainPen: {
              ...item.fountainPen,
              currentInkName: inkName,
              inkColorTag,
              inkedDate: today,
            },
            timeline: [entry, ...item.timeline],
            updatedAt: Date.now(),
          };
        }),
      }));
      showToast('펜입 잉크가 업데이트되었습니다.');
    },
    [commit, showToast]
  );

  const confirmSubscriptionPayment = useCallback(
    (itemId: string) => {
      const today = todayISO();
      commit((prev) => ({
        ...prev,
        items: prev.items.map((item) => {
          if (item.id !== itemId || !item.subscription) return item;
          const nextDate = advanceBillingDate(
            item.subscription.nextBillingDate || today,
            item.subscription.billingCycle,
            item.subscription.customCycleDays
          );
          const entry: TimelineEntry = {
            id: uid('tl'),
            date: today,
            type: 'check',
            content: `정기 결제 확인 완료 (다음 결제일: ${nextDate.replace(/-/g, '.')})`,
            createdAt: Date.now(),
          };
          return {
            ...item,
            subscription: {
              ...item.subscription,
              nextBillingDate: nextDate,
            },
            timeline: [entry, ...item.timeline],
            updatedAt: Date.now(),
          };
        }),
      }));
      showToast('결제 확인 및 다음 결제일이 갱신되었습니다.');
    },
    [commit, showToast]
  );

  const archiveItem = useCallback(
    (itemId: string, archivedDate = todayISO(), note?: string) => {
      commit((prev) => ({
        ...prev,
        items: prev.items.map((item) => {
          if (item.id !== itemId) return item;
          const label =
            item.ownershipType === 'subscription' ? '구독 해지 완료' : '졸업 처리';
          const entry: TimelineEntry = {
            id: uid('tl'),
            date: archivedDate,
            type: 'archive',
            content: note ? `${label}: ${note}` : label,
            createdAt: Date.now(),
          };
          return {
            ...item,
            status: 'archived',
            archivedDate,
            timeline: [entry, ...item.timeline],
            updatedAt: Date.now(),
          };
        }),
      }));
      showToast('아카이브로 이동되었습니다.');
    },
    [commit, showToast]
  );

  const reactivateItem = useCallback(
    (itemId: string) => {
      commit((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === itemId
            ? {
                ...item,
                status: 'active',
                archivedDate: undefined,
                updatedAt: Date.now(),
              }
            : item
        ),
      }));
      showToast('다시 사용·구독 중으로 복구했습니다.');
    },
    [commit, showToast]
  );

  // Car Actions
  const updateCarProfile = useCallback(
    (patch: Partial<CarProfile>, syncUnreplacedConsumables = false) => {
      commit((prev) => {
        const odometerChanged =
          patch.odometer !== undefined && patch.odometer !== prev.car.odometer;
        const prevPurchase = prev.car.purchaseDate;
        const nextPurchase = patch.purchaseDate ?? prevPurchase;

        let consumables = prev.consumables;
        if (syncUnreplacedConsumables && nextPurchase) {
          consumables = prev.consumables.map((c) => {
            const isUnreplaced =
              c.lastReplacedOdometer === 0 ||
              (prevPurchase && c.lastReplacedDate === prevPurchase);
            return isUnreplaced
              ? { ...c, lastReplacedDate: nextPurchase }
              : c;
          });
        }

        return {
          ...prev,
          consumables,
          car: {
            ...prev.car,
            ...patch,
            odometerUpdatedDate:
              patch.odometerUpdatedDate ??
              (odometerChanged ? todayISO() : prev.car.odometerUpdatedDate),
            updatedAt: Date.now(),
          },
        };
      });
      showToast('차량 정보가 업데이트되었습니다.');
    },
    [commit, showToast]
  );

  const upsertConsumable = useCallback(
    (c: CarConsumable) => {
      commit((prev) => {
        const exists = prev.consumables.some((x) => x.id === c.id);
        const consumables = exists
          ? prev.consumables.map((x) => (x.id === c.id ? c : x))
          : [...prev.consumables, c];
        return { ...prev, consumables };
      });
    },
    [commit]
  );

  const deleteConsumable = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        consumables: prev.consumables.filter((c) => c.id !== id),
      }));
      showToast('소모품 항목이 삭제되었습니다.');
    },
    [commit, showToast]
  );

  const replaceConsumableNow = useCallback(
    (consumableId: string) => {
      const today = todayISO();
      commit((prev) => {
        const target = prev.consumables.find((c) => c.id === consumableId);
        if (!target) return prev;

        const updatedConsumables = prev.consumables.map((c) =>
          c.id === consumableId
            ? {
                ...c,
                lastReplacedDate: today,
                lastReplacedOdometer: prev.car.odometer,
              }
            : c
        );

        const autoMaint: MaintenanceLog = {
          id: uid('maint'),
          date: today,
          shopName: '소모품 원터치 교체',
          items: [target.name],
          totalCost: 0,
          odometer: prev.car.odometer,
          memo: '소모품 카드에서 교체 완료 처리됨 (정비 이력에서 비용/정비소 수정 가능)',
          createdAt: Date.now(),
        };

        return {
          ...prev,
          consumables: updatedConsumables,
          maintenanceLogs: [autoMaint, ...prev.maintenanceLogs],
        };
      });
      showToast('교체 완료 및 정비 이력에 자동 등록되었습니다.');
    },
    [commit, showToast]
  );

  const upsertFuelLog = useCallback(
    (log: FuelLog) => {
      commit((prev) => {
        const exists = prev.fuelLogs.some((f) => f.id === log.id);
        const fuelLogs = exists
          ? prev.fuelLogs.map((f) => (f.id === log.id ? log : f))
          : [log, ...prev.fuelLogs];
        const odoUpdated = log.odometer > prev.car.odometer;
        const nextOdometer = odoUpdated ? log.odometer : prev.car.odometer;
        return {
          ...prev,
          fuelLogs,
          car: {
            ...prev.car,
            odometer: nextOdometer,
            odometerUpdatedDate: odoUpdated
              ? log.date
              : prev.car.odometerUpdatedDate,
            updatedAt: odoUpdated ? Date.now() : prev.car.updatedAt,
          },
        };
      });
      showToast('주유 기록이 저장되었습니다.');
    },
    [commit, showToast]
  );

  const deleteFuelLog = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        fuelLogs: prev.fuelLogs.filter((f) => f.id !== id),
      }));
      showToast('주유 기록이 삭제되었습니다.');
    },
    [commit, showToast]
  );

  const upsertMaintenanceLog = useCallback(
    (log: MaintenanceLog, syncConsumableNames?: string[]) => {
      commit((prev) => {
        const exists = prev.maintenanceLogs.some((m) => m.id === log.id);
        const maintenanceLogs = exists
          ? prev.maintenanceLogs.map((m) => (m.id === log.id ? log : m))
          : [log, ...prev.maintenanceLogs];

        const odoUpdated = log.odometer > prev.car.odometer;
        const nextOdometer = odoUpdated ? log.odometer : prev.car.odometer;

        let consumables = prev.consumables;
        if (syncConsumableNames && syncConsumableNames.length > 0) {
          consumables = prev.consumables.map((c) => {
            if (!syncConsumableNames.includes(c.name)) return c;
            // 더 최신 날짜 또는 주행거리일 때만 갱신
            if (
              log.date >= c.lastReplacedDate ||
              log.odometer >= c.lastReplacedOdometer
            ) {
              return {
                ...c,
                lastReplacedDate: log.date,
                lastReplacedOdometer: log.odometer,
              };
            }
            return c;
          });
        }

        return {
          ...prev,
          maintenanceLogs,
          consumables,
          car: {
            ...prev.car,
            odometer: nextOdometer,
            odometerUpdatedDate: odoUpdated
              ? log.date
              : prev.car.odometerUpdatedDate,
            updatedAt: odoUpdated ? Date.now() : prev.car.updatedAt,
          },
        };
      });
      showToast('정비 이력이 저장되었습니다.');
    },
    [commit, showToast]
  );

  const deleteMaintenanceLog = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        maintenanceLogs: prev.maintenanceLogs.filter((m) => m.id !== id),
      }));
      showToast('정비 이력이 삭제되었습니다.');
    },
    [commit, showToast]
  );

  // Settings & Backup
  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      if (patch.notificationsEnabled) {
        void requestNotificationPermission();
      }
      commit((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          ...patch,
        },
      }));
    },
    [commit]
  );

  const addCategory = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      commit((prev) => {
        if (prev.settings.categories.includes(trimmed)) return prev;
        const cats = [...prev.settings.categories];
        const etcIdx = cats.indexOf('기타');
        if (etcIdx >= 0) {
          cats.splice(etcIdx, 0, trimmed);
        } else {
          cats.push(trimmed);
        }
        return {
          ...prev,
          settings: {
            ...prev.settings,
            categories: cats,
          },
        };
      });
      showToast(`카테고리 '${trimmed}' 추가됨`);
    },
    [commit, showToast]
  );

  const moveCategory = useCallback(
    (name: string, delta: -1 | 1) => {
      commit((prev) => {
        const cats = [...prev.settings.categories];
        const idx = cats.indexOf(name);
        const target = idx + delta;
        if (idx < 0 || target < 0 || target >= cats.length) return prev;
        [cats[idx], cats[target]] = [cats[target], cats[idx]];
        return {
          ...prev,
          settings: {
            ...prev.settings,
            categories: cats,
          },
        };
      });
    },
    [commit]
  );

  const renameCategory = useCallback(
    (oldName: string, newName: string) => {
      const trimmed = newName.trim();
      if (!trimmed || oldName === trimmed) return;
      commit((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          categories: prev.settings.categories.map((c) =>
            c === oldName ? trimmed : c
          ),
        },
        items: prev.items.map((item) =>
          item.category === oldName ? { ...item, category: trimmed } : item
        ),
      }));
      showToast('카테고리 이름이 변경되었습니다.');
    },
    [commit, showToast]
  );

  const deleteCategory = useCallback(
    (name: string) => {
      commit((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          categories: prev.settings.categories.filter((c) => c !== name),
        },
      }));
      showToast(`카테고리 '${name}' 삭제됨`);
    },
    [commit, showToast]
  );

  const loadSampleData = useCallback(() => {
    const sample = createSampleData();
    commit((prev) => ({
      ...sample,
      settings: {
        ...sample.settings,
        theme: prev.settings.theme,
        fontScale: prev.settings.fontScale || 'md',
        notificationsEnabled: prev.settings.notificationsEnabled,
      },
    }));
    showToast('샘플 데이터를 불러왔습니다.');
  }, [commit, showToast]);

  const resetAllData = useCallback(() => {
    const empty = createEmptyData();
    commit((prev) => ({
      ...empty,
      settings: {
        ...empty.settings,
        theme: prev.settings.theme,
        fontScale: prev.settings.fontScale || 'md',
        notificationsEnabled: prev.settings.notificationsEnabled,
      },
    }));
    showToast('모든 데이터를 초기화했습니다.');
  }, [commit, showToast]);

  const exportBackupJson = useCallback(() => {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `itemlog-backup-${todayISO().replace(/-/g, '')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('JSON 백업 파일을 내보냈습니다.');
  }, [data, showToast]);

  /* [지금 JSON 덮어쓰기 백업] — 네이티브 브리지가 있으면 Download/MyLog/에 덮어쓰기,
     없는 브라우저/구 APK에서는 일반 다운로드로 폴백한다. */
  const runManualBackup = useCallback(async (): Promise<boolean> => {
    const d = dataRef.current;
    if (!hasBackupContent(d)) {
      showToast('백업할 내용이 없어요 · 자산·구독·기록이 1건 이상 있어야 백업할 수 있어요');
      return false;
    }
    if (hasNativeBackupBridge()) {
      const ok = await writeNativeBackup(d);
      showToast(
        ok
          ? `백업 완료 · ${BACKUP_PATH}`
          : '백업 파일을 저장하지 못했어요 · 저장 공간을 확인해 주세요'
      );
      return ok;
    }
    try {
      triggerWebBackupDownload(d);
      showToast(`백업 파일 다운로드 완료 · ${BACKUP_FILENAME}`);
      return true;
    } catch {
      showToast('백업 파일을 만들지 못했어요');
      return false;
    }
  }, [showToast]);

  const importBackupJson = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<MyLogData>;
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.items)) {
          return { ok: false, error: '올바른 아이템로그 백업 JSON 형식이 아닙니다.' };
        }
        const base = createEmptyData();
        const restored: MyLogData = {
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
            bookCategoryMigrated: parsed.settings?.bookCategoryMigrated === true,
          },
          items: parsed.items,
          consumables: Array.isArray(parsed.consumables)
            ? parsed.consumables
            : base.consumables,
          fuelLogs: Array.isArray(parsed.fuelLogs) ? parsed.fuelLogs : [],
          maintenanceLogs: Array.isArray(parsed.maintenanceLogs)
            ? parsed.maintenanceLogs
            : [],
          updatedAt: Date.now(),
        };
        commit(() => restored);
        showToast('백업 데이터를 성공적으로 복원했습니다.');
        return { ok: true };
      } catch {
        return { ok: false, error: 'JSON 파일을 파싱할 수 없습니다.' };
      }
    },
    [commit, showToast]
  );

  return (
    <AppContext.Provider
      value={{
        data,
        syncStatus,
        user,
        authLoading,
        login,
        register,
        logout,
        toast,
        showToast,
        upsertItem,
        deleteItem,
        addTimelineEntry,
        updateTimelineEntry,
        deleteTimelineEntry,
        markPenCleaned,
        changePenInk,
        confirmSubscriptionPayment,
        archiveItem,
        reactivateItem,
        updateCarProfile,
        upsertConsumable,
        deleteConsumable,
        replaceConsumableNow,
        upsertFuelLog,
        deleteFuelLog,
        upsertMaintenanceLog,
        deleteMaintenanceLog,
        updateSettings,
        addCategory,
        moveCategory,
        renameCategory,
        deleteCategory,
        loadSampleData,
        resetAllData,
        exportBackupJson,
        importBackupJson,
        lastAutoBackup,
        runManualBackup,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
