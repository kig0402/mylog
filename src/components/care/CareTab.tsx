import React, { useMemo, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  ChevronDown,
  Droplets,
  Fuel,
  Gauge,
  History,
  Repeat,
  Wrench,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { buildCareAlerts, CareAlert } from '../../utils/care';
import { formatDate, formatKRW, formatNumber, todayISO } from '../../utils/format';
import { ConfirmDialog } from '../ConfirmDialog';

type FeedFilter = 'all' | 'inventory' | 'fuel' | 'maintenance';

interface UnifiedFeedItem {
  id: string;
  kind: 'inventory' | 'fuel' | 'maintenance';
  date: string;
  timestamp: number;
  title: string;
  detail: string;
  tag: string;
}

export const CareTab: React.FC = () => {
  const {
    data,
    markPenCleaned,
    confirmSubscriptionPayment,
    replaceConsumableNow,
  } = useApp();

  const [feedFilter, setFeedFilter] = useState<FeedFilter>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [visibleCount, setVisibleCount] = useState<number>(10);
  const [pendingReplaceAlert, setPendingReplaceAlert] =
    useState<CareAlert | null>(null);

  const alerts = useMemo(() => buildCareAlerts(data), [data]);

  const handleAlertAction = (alert: CareAlert) => {
    if (alert.kind === 'pen') {
      markPenCleaned(alert.targetId);
    } else if (alert.kind === 'subscription') {
      confirmSubscriptionPayment(alert.targetId);
    } else if (alert.kind === 'consumable') {
      setPendingReplaceAlert(alert);
    }
  };

  const allFeedItems = useMemo<UnifiedFeedItem[]>(() => {
    const list: UnifiedFeedItem[] = [];

    for (const item of data.items) {
      for (const tl of item.timeline) {
        list.push({
          id: `inv_${item.id}_${tl.id}`,
          kind: 'inventory',
          date: tl.date,
          timestamp: tl.createdAt,
          title: item.name,
          detail: tl.content,
          tag: item.category,
        });
      }
    }

    for (const f of data.fuelLogs) {
      list.push({
        id: `fuel_${f.id}`,
        kind: 'fuel',
        date: f.date,
        timestamp: f.createdAt,
        title: `${f.stationName} 주유`,
        detail: `${formatKRW(f.totalCost)} · ${f.liters.toFixed(1)}L (${formatNumber(f.odometer)}km)`,
        tag: '주유',
      });
    }

    for (const m of data.maintenanceLogs) {
      list.push({
        id: `maint_${m.id}`,
        kind: 'maintenance',
        date: m.date,
        timestamp: m.createdAt,
        title: `${m.shopName} · ${m.items.join(', ')}`,
        detail: `${formatKRW(m.totalCost)} (${formatNumber(m.odometer)}km)${
          m.memo ? ` — ${m.memo}` : ''
        }`,
        tag: '정비',
      });
    }

    return list.sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.timestamp - a.timestamp;
    });
  }, [data.items, data.fuelLogs, data.maintenanceLogs]);

  const availableYears = useMemo(() => {
    const set = new Set<string>();
    for (const x of allFeedItems) {
      if (x.date && x.date.length >= 4) set.add(x.date.slice(0, 4));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [allFeedItems]);

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    for (const x of allFeedItems) {
      if (!x.date || x.date.length < 7) continue;
      if (selectedYear !== 'all' && x.date.slice(0, 4) !== selectedYear) {
        continue;
      }
      set.add(x.date.slice(5, 7));
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [allFeedItems, selectedYear]);

  const unifiedFeed = useMemo(() => {
    return allFeedItems.filter((x) => {
      if (feedFilter !== 'all' && x.kind !== feedFilter) return false;
      if (selectedYear !== 'all' && x.date.slice(0, 4) !== selectedYear) {
        return false;
      }
      if (selectedMonth !== 'all' && x.date.slice(5, 7) !== selectedMonth) {
        return false;
      }
      return true;
    });
  }, [allFeedItems, feedFilter, selectedYear, selectedMonth]);

  const visibleFeed = useMemo(
    () => unifiedFeed.slice(0, visibleCount),
    [unifiedFeed, visibleCount]
  );

  return (
    <div className="space-y-5">
      {/* Desktop Header */}
      <div className="hidden md:block pb-1">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          케어 · 알림
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          도래한 관리 항목과 전체 활동 타임라인을 한눈에 확인하세요
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* 1. 상단 통합 케어 알림 보드 */}
      <section className="space-y-2.5 lg:col-span-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold flex items-center gap-1.5 text-slate-900 dark:text-white">
            <BellRing className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            지금 챙겨야 할 케어 ({alerts.length})
          </h2>
          {alerts.length > 0 && (
            <span className="text-[11px] text-slate-400">우선순위순</span>
          )}
        </div>

        {alerts.length === 0 ? (
          <div className="bg-white dark:bg-card-dark rounded-2xl p-6 text-center border border-slate-200/70 dark:border-slate-800">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              모든 항목이 양호한 상태입니다
            </p>
            <p className="text-xs text-slate-400 mt-1">
              만년필 세척, 구독 갱신 D-3, 차량 소모품 임박 시 여기에 자동으로 표시됩니다.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {alerts.map((alert) => {
              const Icon =
                alert.kind === 'pen'
                  ? Droplets
                  : alert.kind === 'subscription'
                    ? Repeat
                    : Gauge;
              const isOverdue = alert.severity === 'overdue';

              return (
                <div
                  key={alert.id}
                  className={`bg-white dark:bg-card-dark rounded-2xl p-3.5 border flex items-center justify-between gap-3 ${
                    isOverdue
                      ? 'border-rose-500/40'
                      : 'border-amber-500/40'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isOverdue
                          ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                          : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md tabular-nums shrink-0 ${
                            isOverdue
                              ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {alert.badgeText}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {alert.title}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                        {alert.subtitle}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAlertAction(alert)}
                    className="shrink-0 px-3 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold active:scale-95 transition"
                  >
                    {alert.actionLabel}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. 하단 통합 활동 타임라인 */}
      <section className="space-y-3 lg:col-span-7">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-sm font-bold flex items-center gap-1.5 text-slate-900 dark:text-white">
            <History className="w-4 h-4 text-slate-500" />
            통합 활동 타임라인
            <span className="text-[11px] font-semibold text-slate-400 tabular-nums ml-0.5">
              {unifiedFeed.length}건
            </span>
          </h2>

          {/* 연도 · 월 드롭다운 필터 */}
          <div className="flex items-center gap-1.5">
            <select
              aria-label="연도 필터"
              value={selectedYear}
              onChange={(e) => {
                const nextYear = e.target.value;
                setSelectedYear(nextYear);
                setSelectedMonth('all');
                setVisibleCount(10);
              }}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-card-dark border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            >
              <option value="all">전체 연도</option>
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}년
                </option>
              ))}
            </select>

            <select
              aria-label="월 필터"
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(e.target.value);
                setVisibleCount(10);
              }}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-card-dark border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            >
              <option value="all">전체 월</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {Number(m)}월
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: '전체' },
              { id: 'inventory', label: '보관함' },
              { id: 'fuel', label: '주유' },
              { id: 'maintenance', label: '정비' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setFeedFilter(f.id);
                setVisibleCount(10);
              }}
              className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 transition ${
                feedFilter === f.id
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-white dark:bg-card-dark text-slate-500 dark:text-slate-400 border border-slate-200/80 dark:border-slate-800'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {unifiedFeed.length === 0 ? (
          <div className="bg-white dark:bg-card-dark rounded-2xl p-6 text-center border border-slate-200/70 dark:border-slate-800">
            <p className="text-xs text-slate-400">
              선택한 조건에 해당하는 활동 기록이 없습니다.
            </p>
          </div>
        ) : (
          <>
            <div className="bg-white dark:bg-card-dark rounded-2xl border border-slate-200/70 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/80">
              {visibleFeed.map((entry) => (
              <div key={entry.id} className="p-3.5 flex items-start gap-3">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                    entry.kind === 'fuel'
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : entry.kind === 'maintenance'
                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                  }`}
                >
                  {entry.kind === 'fuel' ? (
                    <Fuel className="w-4 h-4" />
                  ) : entry.kind === 'maintenance' ? (
                    <Wrench className="w-4 h-4" />
                  ) : (
                    <History className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {entry.title}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400 tabular-nums shrink-0">
                      {formatDate(entry.date)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                    {entry.detail}
                  </p>
                </div>
              </div>
            ))}
            </div>

            {unifiedFeed.length > visibleCount && (
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 10)}
                className="w-full py-2.5 rounded-xl bg-white dark:bg-card-dark border border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 active:scale-[0.99] transition flex items-center justify-center gap-1.5"
              >
                <ChevronDown className="w-3.5 h-3.5" />
                더보기 (남은 {unifiedFeed.length - visibleCount}건)
              </button>
            )}
          </>
        )}
      </section>
      </div>

      <ConfirmDialog
        open={pendingReplaceAlert !== null}
        title="교체 등록하시겠습니까?"
        message={`'${pendingReplaceAlert?.title ?? ''}'을(를) 오늘 날짜(${formatDate(todayISO())})와 현재 주행거리(${formatNumber(data.car.odometer)}km)로 교체 등록합니다.`}
        confirmLabel="교체 등록"
        onCancel={() => setPendingReplaceAlert(null)}
        onConfirm={() => {
          if (pendingReplaceAlert) {
            replaceConsumableNow(pendingReplaceAlert.targetId);
          }
          setPendingReplaceAlert(null);
        }}
      />
    </div>
  );
};
