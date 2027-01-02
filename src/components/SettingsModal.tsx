import React, { useRef, useState } from 'react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Database,
  Download,
  HardDriveDownload,
  LogIn,
  LogOut,
  Moon,
  Plus,
  RefreshCw,
  Smartphone,
  Sun,
  Tag,
  Upload,
  X,
} from 'lucide-react';
import { FontScale, ThemeMode } from '../types';
import { useApp } from '../context/AppContext';
import { getFirebaseProjectId } from '../services/firebase';
import {
  BACKUP_FILENAME,
  BACKUP_PATH,
  formatSeoulStamp,
  hasNativeBackupBridge,
} from '../services/backup';
import { ConfirmDialog } from './ConfirmDialog';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, onClose }) => {
  const {
    data,
    syncStatus,
    user,
    login,
    register,
    logout,
    updateSettings,
    addCategory,
    moveCategory,
    deleteCategory,
    exportBackupJson,
    importBackupJson,
    lastAutoBackup,
    runManualBackup,
    showToast,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [newCategory, setNewCategory] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingDeleteCategory, setPendingDeleteCategory] = useState<string | null>(null);

  if (!open) return null;

  const handleAuth = async (mode: 'login' | 'register') => {
    if (!email.trim() || !password) {
      setAuthError('이메일과 비밀번호를 입력해 주세요.');
      return;
    }
    setAuthBusy(true);
    setAuthError(null);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(email, password);
      }
      setPassword('');
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : '인증 처리 중 오류가 발생했습니다.';
      setAuthError(msg);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importBackupJson(text);
      if (!res.ok) {
        showToast(res.error || '복원에 실패했습니다.');
      }
    } finally {
      e.target.value = '';
    }
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    addCategory(newCategory.trim());
    setNewCategory('');
  };

  const handleAppRefresh = async () => {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update()));
      }
    } catch {
      // ignore cache errors
    }
    window.location.reload();
  };

  const themes: { id: ThemeMode; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'system', label: '시스템', icon: Smartphone },
    { id: 'light', label: '주간', icon: Sun },
    { id: 'dark', label: '다크', icon: Moon },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] flex flex-col bg-surface-light dark:bg-surface-dark rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 py-4 bg-white dark:bg-card-dark border-b border-slate-200/80 dark:border-slate-800">
          <h2 className="text-base font-bold">설정 및 데이터 관리</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 space-y-4 safe-bottom">
          {/* 테마 */}
          <section className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
              화면 테마
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {themes.map(({ id, label, icon: Icon }) => {
                const selected = data.settings.theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => updateSettings({ theme: id })}
                    className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold border transition ${
                      selected
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 글자 크기 조절 */}
          <section className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
              글자 크기
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'sm', label: '작게', preview: 'text-xs' },
                  { id: 'md', label: '보통', preview: 'text-sm' },
                  { id: 'lg', label: '크게', preview: 'text-base' },
                ] as { id: FontScale; label: string; preview: string }[]
              ).map((opt) => {
                const selected = (data.settings.fontScale || 'md') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateSettings({ fontScale: opt.id })}
                    className={`py-2.5 rounded-xl font-semibold border transition flex items-center justify-center gap-1 ${
                      selected
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span className={opt.preview}>가</span>
                    <span className="text-xs">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 로컬 알림 */}
          <section className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold">안드로이드 로컬 푸시 알림</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    만년필 세척 도래, 구독 갱신 D-3, 차량 소모품 교체 임박 알림
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={data.settings.notificationsEnabled}
                onClick={() =>
                  updateSettings({
                    notificationsEnabled: !data.settings.notificationsEnabled,
                  })
                }
                className={`relative w-12 h-7 rounded-full transition shrink-0 ${
                  data.settings.notificationsEnabled
                    ? 'bg-blue-600'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    data.settings.notificationsEnabled ? 'translate-x-5' : ''
                  }`}
                />
              </button>
            </div>
          </section>

          {/* Firebase 동기화 (기존 하루투두 계정 통합) */}
          <section className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cloud className="w-4 h-4 text-blue-500" />
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Firebase 클라우드 동기화 ({getFirebaseProjectId()})
                </h3>
              </div>
              {user && (
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  {syncStatus === 'offline' ? '오프라인 대기' : '동기화 중'}
                </span>
              )}
            </div>

            {user ? (
              <div className="space-y-2.5 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 space-y-1">
                  <p className="font-semibold text-slate-800 dark:text-slate-100">
                    {user.email}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    하루투두·라이프스탬프·드라이브로그와 동일한 Firebase 프로젝트의{' '}
                    <code className="font-mono">haru_users/&#123;uid&#125;/mylog</code>에 안전하게 실시간 동기화됩니다.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  로그아웃
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  기존 앱(하루투두·라이프스탬프 등)에서 쓰시던 이메일·비밀번호로 로그인하면 만료 걱정 없이 실시간 클라우드 동기화와 오프라인 캐시가 활성화됩니다.
                </p>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="이메일"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="비밀번호"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                />
                {authError && (
                  <p className="text-[11px] text-rose-500 font-medium">{authError}</p>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void handleAuth('login')}
                    className="py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold flex items-center justify-center gap-1 disabled:opacity-50"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    로그인
                  </button>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void handleAuth('register')}
                    className="py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold disabled:opacity-50"
                  >
                    계정 만들기
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* 카테고리 편집 */}
          <section className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center gap-2 mb-3">
              <Tag className="w-4 h-4 text-slate-500" />
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                보관함 세부 카테고리 관리
              </h3>
            </div>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {data.settings.categories.map((cat, idx) => (
                <span
                  key={cat}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={() => moveCategory(cat, -1)}
                      className="text-slate-400 hover:text-blue-500"
                      aria-label={`${cat} 앞으로 이동`}
                    >
                      <ChevronLeft className="w-3 h-3" />
                    </button>
                  )}
                  <span>{cat}</span>
                  {idx < data.settings.categories.length - 1 && (
                    <button
                      type="button"
                      onClick={() => moveCategory(cat, 1)}
                      className="text-slate-400 hover:text-blue-500"
                      aria-label={`${cat} 뒤로 이동`}
                    >
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  )}
                  {cat !== '기타' && (
                    <button
                      type="button"
                      onClick={() => setPendingDeleteCategory(cat)}
                      className="text-slate-400 hover:text-rose-500 ml-0.5"
                      aria-label={`${cat} 삭제`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </span>
              ))}
            </div>
            <form onSubmit={handleAddCategory} className="flex gap-2 items-center">
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="새 카테고리명 입력"
                className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              <button
                type="submit"
                className="shrink-0 whitespace-nowrap px-3 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                추가
              </button>
            </form>
          </section>

          {/* 매월 1일 자동 백업 (Download/MyLog 덮어쓰기) */}
          <section className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <HardDriveDownload className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold">매월 1일 자동 백업</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed break-words">
                    매달 처음 앱을 열 때 전체 데이터를{' '}
                    <b className="break-all">{BACKUP_PATH}</b>에 항상 최신 1벌로 덮어쓰기 저장해요. 자산·구독·기록이 없으면 백업하지 않아요.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-label="매월 1일 자동 백업"
                aria-checked={data.settings.monthlyAutoBackup !== false}
                data-testid="monthly-backup-toggle"
                onClick={() => {
                  const next = data.settings.monthlyAutoBackup === false;
                  updateSettings({ monthlyAutoBackup: next });
                  showToast(
                    next
                      ? '매월 1일 자동 백업을 켰어요 · 이번 달 첫 실행 때 백업해요'
                      : '매월 1일 자동 백업을 껐어요'
                  );
                }}
                className={`relative w-12 h-7 rounded-full transition shrink-0 ${
                  data.settings.monthlyAutoBackup !== false
                    ? 'bg-blue-600'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    data.settings.monthlyAutoBackup !== false ? 'translate-x-5' : ''
                  }`}
                />
              </button>
            </div>
            <button
              type="button"
              data-testid="manual-backup-button"
              onClick={() => void runManualBackup()}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold active:scale-95 transition"
            >
              <Download className="w-4 h-4 shrink-0" />
              지금 JSON 덮어쓰기 백업
            </button>
            <p
              data-testid="last-auto-backup"
              className="text-[11px] text-slate-500 dark:text-slate-400 break-words leading-relaxed"
            >
              최근 자동 백업:{' '}
              {lastAutoBackup.at
                ? `${formatSeoulStamp(lastAutoBackup.at)} · ${BACKUP_PATH}`
                : `아직 없음 · ${BACKUP_PATH}`}
            </p>
            {!hasNativeBackupBridge() && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400 leading-relaxed">
                지금은 브라우저/구 APK예요 · 자동 덮어쓰기 백업은 Android 앱(APK)에서 동작하고,
                위 버튼을 누르면 일반 파일 다운로드({BACKUP_FILENAME})로 저장돼요.
              </p>
            )}
          </section>

          {/* JSON 백업 및 복원 */}
          <section className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center gap-2 mb-3">
              <Database className="w-4 h-4 text-slate-500" />
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                JSON 백업 및 복원 (섬네일 포함)
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={exportBackupJson}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold active:scale-95 transition"
              >
                <Download className="w-4 h-4" />
                JSON 내보내기
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-slate-700 active:scale-95 transition"
              >
                <Upload className="w-4 h-4" />
                JSON 가져오기
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>
          </section>

          {/* 앱 업데이트 및 새로고침 */}
          <section className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              앱 업데이트 · 새로고침
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <a
                href="https://github.com/kig0402/itemlog/releases/latest/download/itemlog-latest.apk"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold active:scale-95 transition"
              >
                <Download className="w-4 h-4 shrink-0" />
                최신 APK 받기
              </a>
              <button
                type="button"
                onClick={() => void handleAppRefresh()}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-slate-700 active:scale-95 transition"
              >
                <RefreshCw className="w-4 h-4 shrink-0" />
                앱 새로고침
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              안드로이드는 최신 APK를 바로 받아 덮어쓰기 설치하고, 맥북·PC 크롬 앱은 새로고침으로 최신 버전을 반영할 수 있습니다.
            </p>
          </section>

          <p className="text-center text-[11px] text-slate-400 pb-2">
            아이템로그 (ItemLog) v1.0 · 개인 생활 자산·구독·디지털 통합 관리
          </p>
        </div>
      </div>

      <ConfirmDialog
        open={pendingDeleteCategory !== null}
        title="삭제하시겠습니까?"
        message={`'${pendingDeleteCategory ?? ''}' 카테고리를 삭제합니다.`}
        onCancel={() => setPendingDeleteCategory(null)}
        onConfirm={() => {
          if (pendingDeleteCategory) {
            deleteCategory(pendingDeleteCategory);
          }
          setPendingDeleteCategory(null);
        }}
      />
    </div>
  );
};
