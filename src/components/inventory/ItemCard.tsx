import React from 'react';
import { Droplets } from 'lucide-react';
import { MyLogItem } from '../../types';
import {
  formatKRW,
  getFountainPenCleaningStatus,
  getItemDailyCost,
  getItemUsageDays,
  getSubscriptionDDay,
  getSubscriptionMonthlyCost,
  getSubscriptionTotalSpend,
} from '../../utils/format';
import { BadgeDisplay } from '../BadgeDisplay';

interface ItemCardProps {
  item: MyLogItem;
  onClick: () => void;
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  stored: {
    label: '보관 중',
    cls: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
  },
  repair: {
    label: '수리 중',
    cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  },
};

export const ItemCard: React.FC<ItemCardProps> = ({ item, onClick }) => {
  const days = getItemUsageDays(item);
  const dailyCost = getItemDailyCost(item);
  const isSub = item.ownershipType === 'subscription';
  const isArchived = item.status === 'archived';
  const dDay = getSubscriptionDDay(item);
  const monthlySub = getSubscriptionMonthlyCost(item);
  const penStatus = getFountainPenCleaningStatus(item);

  const renderDDayBadge = () => {
    if (dDay === null) return null;
    const isUrgent = dDay <= 3;
    const label =
      dDay === 0 ? 'D-Day' : dDay > 0 ? `D-${dDay}` : `D+${Math.abs(dDay)}`;
    return (
      <span
        className={`text-xs font-bold tabular-nums px-2 py-0.5 rounded-lg ${
          isUrgent
            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
            : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
        }`}
      >
        {label}
      </span>
    );
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left bg-white dark:bg-card-dark rounded-2xl p-3.5 border border-slate-200/70 dark:border-slate-800/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)] active:scale-[0.99] transition flex items-center gap-3.5"
    >
      <BadgeDisplay
        thumbnailBase64={item.thumbnailBase64}
        badge={item.badge}
        name={item.name}
        size="md"
      />

      <div className="flex-1 min-w-0">
        {/* Top Row: Name & Counter */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100 truncate">
              {item.name}
            </h3>
            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
              <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                {item.category}
              </span>
              {STATUS_BADGE[item.status] && (
                <span
                  className={`text-[11px] font-medium px-1.5 py-0.5 rounded-md ${STATUS_BADGE[item.status].cls}`}
                >
                  {STATUS_BADGE[item.status].label}
                </span>
              )}
              {isArchived && (
                <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                  {isSub ? '해지 완료' : '졸업'}
                </span>
              )}
            </div>
          </div>

          <div className="shrink-0 text-right">
            {isArchived ? (
              <span className="text-xs font-bold tabular-nums text-slate-500 dark:text-slate-400">
                총 {days.toLocaleString('ko-KR')}일
              </span>
            ) : isSub ? (
              renderDDayBadge()
            ) : (
              <span className="text-xs font-bold tabular-nums px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                D+{days.toLocaleString('ko-KR')}
              </span>
            )}
          </div>
        </div>

        {/* Bottom Row: Cost Summary & Fountain Pen Badges */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
          {isArchived ? (
            isSub ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                누적 지출{' '}
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {formatKRW(getSubscriptionTotalSpend(item))}
                </span>
              </p>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                하루{' '}
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {formatKRW(dailyCost)}
                </span>{' '}
                · {formatKRW(item.price)}
              </p>
            )
          ) : isSub ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              월{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {formatKRW(monthlySub)}
              </span>
              <span className="mx-1 text-slate-300 dark:text-slate-600">/</span>
              하루 {formatKRW(dailyCost)}
            </p>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              하루{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {formatKRW(dailyCost)}
              </span>
              <span className="mx-1 text-slate-300 dark:text-slate-600">·</span>
              {formatKRW(item.price)}
            </p>
          )}

          {/* Fountain Pen Extra Badges */}
          {penStatus.isPen && item.fountainPen && (
            <div className="flex items-center gap-1.5">
              {item.fountainPen.currentInkName && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 max-w-[130px] truncate">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: item.fountainPen.inkColorTag || '#1E3A5F' }}
                  />
                  <span className="truncate">{item.fountainPen.currentInkName}</span>
                </span>
              )}
              {penStatus.isDue && (
                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
                  <Droplets className="w-3 h-3" />
                  세척 권장
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </button>
  );
};
