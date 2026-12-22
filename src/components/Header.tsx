import React from 'react';
import { Cloud, CloudOff, HardDrive, Search, Settings } from 'lucide-react';
import { MainTab } from '../types';
import { useApp } from '../context/AppContext';

interface HeaderProps {
  activeTab: MainTab;
  onOpenSettings: () => void;
  onOpenSearch: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenSettings,
  onOpenSearch,
}) => {
  const { syncStatus } = useApp();

  const renderSyncPill = () => {
    switch (syncStatus) {
      case 'synced':
        return (
          <span
            style={{ fontSize: '11px' }}
            className="inline-flex items-center gap-1 font-semibold px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 whitespace-nowrap shrink-0 leading-none"
          >
            <Cloud className="w-3 h-3 shrink-0" />
            동기화
          </span>
        );
      case 'offline':
        return (
          <span
            style={{ fontSize: '11px' }}
            className="inline-flex items-center gap-1 font-semibold px-2 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 whitespace-nowrap shrink-0 leading-none"
          >
            <CloudOff className="w-3 h-3 shrink-0" />
            오프라인
          </span>
        );
      case 'connecting':
        return (
          <span
            style={{ fontSize: '11px' }}
            className="inline-flex items-center gap-1 font-semibold px-2 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 whitespace-nowrap shrink-0 leading-none"
          >
            <Cloud className="w-3 h-3 animate-pulse shrink-0" />
            연결 중
          </span>
        );
      case 'error':
        return (
          <span
            style={{ fontSize: '11px' }}
            className="inline-flex items-center gap-1 font-semibold px-2 py-1 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 whitespace-nowrap shrink-0 leading-none"
          >
            <CloudOff className="w-3 h-3 shrink-0" />
            오류
          </span>
        );
      default:
        return (
          <span
            style={{ fontSize: '11px' }}
            className="inline-flex items-center gap-1 font-semibold px-2 py-1 rounded-full bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400 whitespace-nowrap shrink-0 leading-none"
          >
            <HardDrive className="w-3 h-3 shrink-0" />
            로컬
          </span>
        );
    }
  };

  return (
    <header className="md:hidden sticky top-0 z-30 safe-top bg-surface-light/85 dark:bg-surface-dark/85 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800/80">
      <div className="max-w-lg mx-auto px-4 h-[58px] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="./icon.svg"
            alt="마이로그"
            className="w-7 h-7 rounded-lg shadow-sm shadow-blue-600/15 shrink-0"
          />
          <span
            style={{ fontSize: 'clamp(19px, 5.2vw, 22px)' }}
            className="font-black tracking-tight text-slate-900 dark:text-white leading-none whitespace-nowrap"
          >
            마이로그
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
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
