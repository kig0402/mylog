import React from 'react';
import { Cloud, CloudOff, HardDrive, Search, Settings } from 'lucide-react';
import { MainTab } from '../types';
import { useApp } from '../context/AppContext';

interface HeaderProps {
  activeTab: MainTab;
  onOpenSettings: () => void;
  onOpenSearch: () => void;
}

const TAB_TITLES: Record<MainTab, string> = {
  inventory: '보관함',
  car: '차계부',
  calendar: '캘린더',
  care: '케어 · 알림',
  stats: '통계',
};

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onOpenSettings,
  onOpenSearch,
}) => {
  const { syncStatus } = useApp();

  const renderSyncPill = () => {
    switch (syncStatus) {
      case 'synced':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Cloud className="w-3 h-3" />
            동기화
          </span>
        );
      case 'offline':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <CloudOff className="w-3 h-3" />
            오프라인
          </span>
        );
      case 'connecting':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Cloud className="w-3 h-3 animate-pulse" />
            연결 중
          </span>
        );
      case 'error':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400">
            <CloudOff className="w-3 h-3" />
            동기화 오류
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
            <HardDrive className="w-3 h-3" />
            로컬
          </span>
        );
    }
  };

  return (
    <header className="md:hidden sticky top-0 z-30 safe-top bg-surface-light/85 dark:bg-surface-dark/85 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800/80">
      <div className="max-w-lg mx-auto px-4 h-[58px] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src="./icon.svg"
            alt="마이로그"
            className="w-7 h-7 rounded-lg shadow-sm shadow-blue-600/15 shrink-0"
          />
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span className="text-[22px] font-black tracking-tight text-slate-900 dark:text-white leading-none shrink-0">
              마이로그
            </span>
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 truncate">
              {TAB_TITLES[activeTab]}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {renderSyncPill()}
          <button
            type="button"
            onClick={onOpenSearch}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 active:scale-95 transition"
            aria-label="통합 검색"
          >
            <Search className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 active:scale-95 transition"
            aria-label="설정"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};
