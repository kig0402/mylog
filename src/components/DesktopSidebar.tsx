import React from 'react';
import {
  Archive,
  Bell,
  Calendar,
  Car,
  Cloud,
  CloudOff,
  HardDrive,
  PieChart,
  Search,
  Settings,
} from 'lucide-react';
import { MainTab } from '../types';
import { useApp } from '../context/AppContext';

interface DesktopSidebarProps {
  activeTab: MainTab;
  onChange: (tab: MainTab) => void;
  careAlertCount: number;
  onOpenSettings: () => void;
  onOpenSearch: () => void;
}

const NAV_ITEMS: {
  id: MainTab;
  label: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'inventory', label: '보관함', desc: '애장품 · 구독 · 디지털', icon: Archive },
  { id: 'car', label: '차계부', desc: '소모품 · 주유 · 정비', icon: Car },
  { id: 'calendar', label: '캘린더', desc: '월간 기록 · 교체 예정일', icon: Calendar },
  { id: 'care', label: '케어 · 알림', desc: '도래 항목 · 통합 타임라인', icon: Bell },
  { id: 'stats', label: '통계', desc: '자산 · 구독 · 차량 리포트', icon: PieChart },
];

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  activeTab,
  onChange,
  careAlertCount,
  onOpenSettings,
  onOpenSearch,
}) => {
  const { syncStatus, user } = useApp();

  const renderSyncBadge = () => {
    if (syncStatus === 'synced') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          <Cloud className="w-3.5 h-3.5" />
          클라우드 동기화됨
        </span>
      );
    }
    if (syncStatus === 'offline') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
          <CloudOff className="w-3.5 h-3.5" />
          오프라인 캐시 모드
        </span>
      );
    }
    if (syncStatus === 'connecting') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
          <Cloud className="w-3.5 h-3.5 animate-pulse" />
          연결 중...
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
        <HardDrive className="w-3.5 h-3.5" />
        로컬 저장소 모드
      </span>
    );
  };

  return (
    <aside className="hidden md:flex md:flex-col w-64 shrink-0 sticky top-0 h-screen bg-white/80 dark:bg-card-dark/80 backdrop-blur-xl border-r border-slate-200/80 dark:border-slate-800/90 px-4 py-6 select-none">
      {/* Brand */}
      <div className="flex items-center gap-3 px-2 mb-5">
        <img
          src="./icon.svg"
          alt="마이로그"
          className="w-9 h-9 rounded-xl shadow-sm"
        />
        <div>
          <h1 className="text-[17px] font-bold tracking-tight text-slate-900 dark:text-white leading-none">
            마이로그
          </h1>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
            MyLog Personal Manager
          </p>
        </div>
      </div>

      {/* Unified Search Trigger */}
      <button
        type="button"
        onClick={onOpenSearch}
        className="w-full mb-4 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 text-slate-500 dark:text-slate-400 text-xs transition"
      >
        <span className="inline-flex items-center gap-2">
          <Search className="w-3.5 h-3.5" />
          통합 검색...
        </span>
        <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white dark:bg-card-dark text-slate-400 border border-slate-200 dark:border-slate-700">
          ⌘K
        </kbd>
      </button>

      {/* Navigation */}
      <nav className="flex-1 space-y-1">
        {NAV_ITEMS.map(({ id, label, desc, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-left transition ${
                active
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/90 dark:hover:bg-slate-800/80'
              }`}
            >
              <Icon
                className={`w-[18px] h-[18px] shrink-0 ${
                  active ? 'text-white' : 'text-slate-400 dark:text-slate-500'
                }`}
              />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold leading-tight">{label}</p>
                <p
                  className={`text-[11px] truncate mt-0.5 ${
                    active ? 'text-blue-100' : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {desc}
                </p>
              </div>
              {id === 'care' && careAlertCount > 0 && (
                <span
                  className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center tabular-nums ${
                    active
                      ? 'bg-white text-blue-600'
                      : 'bg-rose-500 text-white'
                  }`}
                >
                  {careAlertCount > 9 ? '9+' : careAlertCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer: Sync Status & Settings */}
      <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-2.5">
        <div className="px-2 space-y-1">
          {renderSyncBadge()}
          {user?.email && (
            <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-200 text-xs font-semibold transition"
        >
          <Settings className="w-4 h-4" />
          설정 · 계정 · JSON 백업
        </button>
      </div>
    </aside>
  );
};
