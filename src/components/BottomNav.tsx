import React from 'react';
import { Archive, Bell, Calendar, Car, PieChart } from 'lucide-react';
import { MainTab } from '../types';

interface BottomNavProps {
  activeTab: MainTab;
  onChange: (tab: MainTab) => void;
  careAlertCount: number;
}

const NAV_ITEMS: { id: MainTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'inventory', label: '보관함', icon: Archive },
  { id: 'car', label: '차계부', icon: Car },
  { id: 'calendar', label: '캘린더', icon: Calendar },
  { id: 'care', label: '케어·알림', icon: Bell },
  { id: 'stats', label: '통계', icon: PieChart },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChange,
  careAlertCount,
}) => {
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 safe-bottom bg-white/90 dark:bg-card-dark/90 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800">
      <div className="max-w-lg mx-auto grid grid-cols-5 h-[60px] pt-1.5 pb-1 px-1">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 transition active:scale-95 ${
                active
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {id === 'care' && careAlertCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {careAlertCount > 9 ? '9+' : careAlertCount}
                  </span>
                )}
              </div>
              <span className={`text-[10px] whitespace-nowrap ${active ? 'font-semibold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
