import React, { useMemo } from 'react';
import { Award, CreditCard, Package, TrendingDown } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  formatKRW,
  getItemDailyCost,
  getItemUsageDays,
  getSubscriptionAnnualCost,
  getSubscriptionMonthlyCost,
} from '../../utils/format';
import { AutoFitText } from '../AutoFitText';
import { CarStatsBlock } from './CarStatsBlock';

export const StatsTab: React.FC = () => {
  const { data } = useApp();

  // 1. 소유 자산 (실물 · 무형)
  const assetStats = useMemo(() => {
    const owned = data.items.filter((i) => i.ownershipType !== 'subscription');
    const active = owned.filter((i) => i.status !== 'archived');
    const archived = owned.filter((i) => i.status === 'archived');
    const totalPurchase = owned.reduce((acc, i) => acc + i.price, 0);
    const avgDays =
      owned.length > 0
        ? Math.round(
            owned.reduce((acc, i) => acc + getItemUsageDays(i), 0) / owned.length
          )
        : 0;

    const longestTop3 = [...owned]
      .sort((a, b) => getItemUsageDays(b) - getItemUsageDays(a))
      .slice(0, 3);

    const bestValueTop3 = [...owned]
      .filter((i) => i.price > 0)
      .sort((a, b) => getItemDailyCost(a) - getItemDailyCost(b))
      .slice(0, 3);

    const byCategoryMap = new Map<string, number>();
    for (const i of owned) {
      byCategoryMap.set(i.category, (byCategoryMap.get(i.category) || 0) + i.price);
    }
    const byCategory = Array.from(byCategoryMap.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        pct: totalPurchase > 0 ? Math.round((amount / totalPurchase) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    return {
      totalCount: owned.length,
      activeCount: active.length,
      archivedCount: archived.length,
      totalPurchase,
      avgDays,
      longestTop3,
      bestValueTop3,
      byCategory,
    };
  }, [data.items]);

  // 2. 구독 고정비
  const subStats = useMemo(() => {
    const activeSubs = data.items.filter(
      (i) => i.ownershipType === 'subscription' && i.status !== 'archived'
    );

    const monthlyExpected = activeSubs.reduce(
      (acc, i) => acc + getSubscriptionMonthlyCost(i),
      0
    );
    const annualTotal = activeSubs.reduce(
      (acc, i) => acc + getSubscriptionAnnualCost(i),
      0
    );
    const dailyAvg = annualTotal / 365;

    const byCatMap = new Map<string, number>();
    for (const i of activeSubs) {
      const m = getSubscriptionMonthlyCost(i);
      byCatMap.set(i.category, (byCatMap.get(i.category) || 0) + m);
    }
    const byCategory = Array.from(byCatMap.entries())
      .map(([category, monthly]) => ({
        category,
        monthly,
        pct:
          monthlyExpected > 0 ? Math.round((monthly / monthlyExpected) * 100) : 0,
      }))
      .sort((a, b) => b.monthly - a.monthly);

    return {
      count: activeSubs.length,
      monthlyExpected,
      annualTotal,
      dailyAvg,
      byCategory,
    };
  }, [data.items]);

  return (
    <div className="space-y-4">
      {/* Desktop Header */}
      <div className="hidden md:block pb-1">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          통계 리포트
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          소유 자산 · 구독 고정비 · 차량 유지비를 분리하여 분석합니다
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
      {/* BLOCK 1: 나의 소유 자산 (실물 · 무형) */}
      <section className="lg:col-span-2 bg-white dark:bg-card-dark rounded-2xl p-4 md:p-5 border border-slate-200/70 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold flex items-center gap-1.5 text-slate-900 dark:text-white min-w-0 truncate">
            <Package className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="truncate">나의 소유 자산</span>
            <span className="text-[11px] font-medium text-slate-400 shrink-0">
              (실물·무형)
            </span>
          </h2>
          <span className="text-[11px] text-slate-400 tabular-nums whitespace-nowrap shrink-0">
            사용 {assetStats.activeCount} · 졸업 {assetStats.archivedCount}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="min-w-0 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
            <p className="text-[11px] text-slate-400">총 누적 구매액</p>
            <AutoFitText
              align="left"
              className="text-base font-extrabold tabular-nums mt-0.5 text-slate-900 dark:text-white"
            >
              {formatKRW(assetStats.totalPurchase)}
            </AutoFitText>
          </div>
          <div className="min-w-0 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
            <p className="text-[11px] text-slate-400">평균 사용 일수</p>
            <AutoFitText
              align="left"
              className="text-base font-extrabold tabular-nums mt-0.5 text-slate-900 dark:text-white"
            >
              {assetStats.avgDays.toLocaleString('ko-KR')}일
            </AutoFitText>
          </div>
        </div>

        {/* 최장기 사용 TOP 3 */}
        {assetStats.longestTop3.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-amber-500" />
              최장기 사용 TOP 3
            </p>
            <div className="space-y-1.5">
              {assetStats.longestTop3.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/50"
                >
                  <span className="truncate pr-2 font-medium text-slate-700 dark:text-slate-200">
                    <span className="font-bold text-slate-400 mr-1.5">{idx + 1}.</span>
                    {item.name}
                  </span>
                  <span className="font-bold tabular-nums text-slate-900 dark:text-white shrink-0">
                    D+{getItemUsageDays(item).toLocaleString('ko-KR')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 1일 비용 최저(가성비 1위) TOP 3 */}
        {assetStats.bestValueTop3.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <TrendingDown className="w-3.5 h-3.5 text-emerald-500" />
              1일 비용 최저 (가성비 TOP 3)
            </p>
            <div className="space-y-1.5">
              {assetStats.bestValueTop3.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/50"
                >
                  <span className="truncate pr-2 font-medium text-slate-700 dark:text-slate-200">
                    <span className="font-bold text-slate-400 mr-1.5">{idx + 1}.</span>
                    {item.name}
                  </span>
                  <span className="font-bold tabular-nums text-emerald-600 dark:text-emerald-400 shrink-0">
                    하루 {formatKRW(getItemDailyCost(item))}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 카테고리별 구매 금액 비중 */}
        {assetStats.byCategory.length > 0 && (
          <div className="space-y-2 pt-1">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              카테고리별 구매 금액 비중
            </p>
            {assetStats.byCategory.map((row) => (
              <div key={row.category} className="space-y-1">
                <div className="flex justify-between text-xs tabular-nums">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {row.category}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {formatKRW(row.amount)}{' '}
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      ({row.pct}%)
                    </span>
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-500"
                    style={{ width: `${Math.max(2, row.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* BLOCK 2: 나의 구독 고정비 */}
      <section className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold flex items-center gap-1.5 text-slate-900 dark:text-white min-w-0 truncate">
            <CreditCard className="w-4 h-4 text-rose-500 shrink-0" />
            <span className="truncate">나의 구독 고정비</span>
          </h2>
          <span className="text-[11px] text-slate-400 tabular-nums whitespace-nowrap shrink-0">
            구독 중 {subStats.count}건
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="min-w-0 p-2 sm:p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
            <p className="text-[10px] text-slate-400 truncate">이번 달 예상</p>
            <AutoFitText className="text-sm font-extrabold tabular-nums mt-0.5 text-slate-900 dark:text-white">
              {formatKRW(subStats.monthlyExpected)}
            </AutoFitText>
          </div>
          <div className="min-w-0 p-2 sm:p-2.5 rounded-xl bg-rose-500/10">
            <p className="text-[10px] text-rose-600 dark:text-rose-400 font-semibold truncate">
              연간 총 지출
            </p>
            <AutoFitText className="text-sm font-extrabold tabular-nums mt-0.5 text-rose-600 dark:text-rose-400">
              {formatKRW(subStats.annualTotal)}
            </AutoFitText>
          </div>
          <div className="min-w-0 p-2 sm:p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
            <p className="text-[10px] text-slate-400 truncate">하루 평균</p>
            <AutoFitText className="text-sm font-extrabold tabular-nums mt-0.5 text-slate-900 dark:text-white">
              {formatKRW(subStats.dailyAvg)}
            </AutoFitText>
          </div>
        </div>

        {subStats.byCategory.length > 0 ? (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              카테고리별 월 구독 지출 비중
            </p>
            {subStats.byCategory.map((row) => (
              <div key={row.category} className="space-y-1">
                <div className="flex justify-between text-xs tabular-nums">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {row.category}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    월 {formatKRW(row.monthly)}{' '}
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      ({row.pct}%)
                    </span>
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-rose-500"
                    style={{ width: `${Math.max(2, row.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 text-center py-2">
            활성화된 정기 구독이 없습니다.
          </p>
        )}
      </section>

      {/* BLOCK 3: 나의 차량 유지비 (일간 · 월간 · 연간 + 좌우 스와이프) */}
      <CarStatsBlock
        fuelLogs={data.fuelLogs}
        maintenanceLogs={data.maintenanceLogs}
      />
      </div>
    </div>
  );
};
