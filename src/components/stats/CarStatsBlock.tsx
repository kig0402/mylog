import React, { useMemo, useRef, useState } from 'react';
import { Car, ChevronLeft, ChevronRight } from 'lucide-react';
import { FuelLog, MaintenanceLog } from '../../types';
import { formatKRW, formatNumber, todayISO } from '../../utils/format';
import { AutoFitText } from '../AutoFitText';

type CarPeriod = 'day' | 'month' | 'year';

interface CarStatsBlockProps {
  fuelLogs: FuelLog[];
  maintenanceLogs: MaintenanceLog[];
}

function shiftYearMonth(year: number, month: number, delta: number) {
  let y = year;
  let m = month + delta;
  while (m < 1) {
    m += 12;
    y -= 1;
  }
  while (m > 12) {
    m -= 12;
    y += 1;
  }
  return { year: y, month: m };
}

function formatCompactKRW(amount: number): string {
  if (amount <= 0) return '';
  if (amount >= 100000000) {
    return `${(amount / 100000000).toFixed(1)}억`;
  }
  if (amount >= 10000) {
    const man = Math.round((amount / 10000) * 10) / 10;
    return `${man}만`;
  }
  return formatNumber(amount);
}

function formatBarValue(amount: number, period: CarPeriod): string {
  if (amount <= 0) return '';
  if (period === 'month') {
    // 월간: 소수점 첫째자리까지 만원 단위 숫자로만 (예: 185,000 -> 18.5)
    const man = Math.round((amount / 10000) * 10) / 10;
    return String(man);
  }
  if (period === 'year') {
    // 연간: 소수점 제외한 만원 단위 숫자로만 (예: 185,000 -> 19)
    return Math.round(amount / 10000).toLocaleString('ko-KR');
  }
  return formatCompactKRW(amount);
}

interface PeriodSnapshot {
  title: string;
  fuelCost: number;
  maintCost: number;
  totalCarCost: number;
  bars: { key: string; label: string; amount: number }[];
  maxAmount: number;
}

export const CarStatsBlock: React.FC<CarStatsBlockProps> = ({
  fuelLogs,
  maintenanceLogs,
}) => {
  const today = todayISO();
  const currentYear = Number(today.slice(0, 4));
  const currentMonth = Number(today.slice(5, 7));

  const [carPeriod, setCarPeriod] = useState<CarPeriod>('day');
  const [dayYear, setDayYear] = useState(currentYear);
  const [dayMonth, setDayMonth] = useState(currentMonth);
  const [monthTabYear, setMonthTabYear] = useState(currentYear);
  const [yearRangeEnd, setYearRangeEnd] = useState(() =>
    Math.max(currentYear, 2026)
  );

  // 3-panel continuous swipe state
  const [trackPercent, setTrackPercent] = useState(0);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [animateTrack, setAnimateTrack] = useState(false);
  const animatingRef = useRef(false);
  const touchRef = useRef<{
    active: boolean;
    locked: 'h' | 'v' | null;
    startX: number;
    startY: number;
    startTime: number;
    lastX: number;
  }>({
    active: false,
    locked: null,
    startX: 0,
    startY: 0,
    startTime: 0,
    lastX: 0,
  });

  const buildSnapshot = (delta: number): PeriodSnapshot => {
    if (carPeriod === 'day') {
      const { year, month } = shiftYearMonth(dayYear, dayMonth, delta);
      const ym = `${year}-${String(month).padStart(2, '0')}`;
      const fList = fuelLogs.filter((f) => (f.date || '').startsWith(ym));
      const mList = maintenanceLogs.filter((m) => (m.date || '').startsWith(ym));
      const fuelCost = fList.reduce((acc, f) => acc + f.totalCost, 0);
      const maintCost = mList.reduce((acc, m) => acc + m.totalCost, 0);

      const dayMap = new Map<string, number>();
      for (const f of fList) {
        dayMap.set(f.date, (dayMap.get(f.date) || 0) + f.totalCost);
      }
      for (const m of mList) {
        dayMap.set(m.date, (dayMap.get(m.date) || 0) + m.totalCost);
      }

      const bars = Array.from(dayMap.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([date, amount]) => ({
          key: date,
          label: `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`,
          amount,
        }));

      return {
        title: `${year}년 ${month}월`,
        fuelCost,
        maintCost,
        totalCarCost: fuelCost + maintCost,
        bars,
        maxAmount: bars.reduce((mx, b) => Math.max(mx, b.amount), 0),
      };
    }

    if (carPeriod === 'month') {
      const year = monthTabYear + delta;
      const yStr = String(year);
      const fList = fuelLogs.filter((f) => (f.date || '').startsWith(yStr));
      const mList = maintenanceLogs.filter((m) => (m.date || '').startsWith(yStr));
      const fuelCost = fList.reduce((acc, f) => acc + f.totalCost, 0);
      const maintCost = mList.reduce((acc, m) => acc + m.totalCost, 0);

      const monthTotals = Array.from({ length: 12 }, () => 0);
      for (const f of fList) {
        const m = Number((f.date || '').slice(5, 7));
        if (m >= 1 && m <= 12) monthTotals[m - 1] += f.totalCost;
      }
      for (const mLog of mList) {
        const m = Number((mLog.date || '').slice(5, 7));
        if (m >= 1 && m <= 12) monthTotals[m - 1] += mLog.totalCost;
      }

      const bars = monthTotals.map((amount, idx) => ({
        key: `${year}-${idx + 1}`,
        label: `${idx + 1}`,
        amount,
      }));

      return {
        title: `${year}년`,
        fuelCost,
        maintCost,
        totalCarCost: fuelCost + maintCost,
        bars,
        maxAmount: bars.reduce((mx, b) => Math.max(mx, b.amount), 0),
      };
    }

    // 연간: 5년 단위 범위 (예: 2022년~2026년)
    const endYear = yearRangeEnd + delta * 5;
    const startYear = endYear - 4;
    const years = Array.from({ length: 5 }, (_, i) => startYear + i);

    const yearMap = new Map<number, number>();
    let fuelCost = 0;
    let maintCost = 0;

    for (const f of fuelLogs) {
      const y = Number((f.date || '').slice(0, 4));
      if (y >= startYear && y <= endYear) {
        fuelCost += f.totalCost;
        yearMap.set(y, (yearMap.get(y) || 0) + f.totalCost);
      }
    }
    for (const m of maintenanceLogs) {
      const y = Number((m.date || '').slice(0, 4));
      if (y >= startYear && y <= endYear) {
        maintCost += m.totalCost;
        yearMap.set(y, (yearMap.get(y) || 0) + m.totalCost);
      }
    }

    const bars = years.map((y) => ({
      key: String(y),
      label: `${y}년`,
      amount: yearMap.get(y) || 0,
    }));

    return {
      title: `${startYear}년 ~ ${endYear}년`,
      fuelCost,
      maintCost,
      totalCarCost: fuelCost + maintCost,
      bars,
      maxAmount: bars.reduce((mx, b) => Math.max(mx, b.amount), 0),
    };
  };

  const panels = useMemo(
    () => [buildSnapshot(-1), buildSnapshot(0), buildSnapshot(1)],
    [carPeriod, dayYear, dayMonth, monthTabYear, yearRangeEnd, fuelLogs, maintenanceLogs]
  );

  const shiftPeriod = (delta: number) => {
    if (carPeriod === 'day') {
      const next = shiftYearMonth(dayYear, dayMonth, delta);
      setDayYear(next.year);
      setDayMonth(next.month);
    } else if (carPeriod === 'month') {
      setMonthTabYear((y) => y + delta);
    } else {
      setYearRangeEnd((y) => y + delta * 5);
    }
  };

  const triggerSlide = (delta: number) => {
    if (animatingRef.current) return;
    animatingRef.current = true;
    setAnimateTrack(true);
    setDragOffsetX(0);
    setTrackPercent(delta > 0 ? -100 : 100);

    window.setTimeout(() => {
      setAnimateTrack(false);
      shiftPeriod(delta);
      setTrackPercent(0);
      animatingRef.current = false;
    }, 220);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (animatingRef.current) return;
    const t = e.touches[0];
    touchRef.current = {
      active: true,
      locked: null,
      startX: t.clientX,
      startY: t.clientY,
      startTime: Date.now(),
      lastX: t.clientX,
    };
    setAnimateTrack(false);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const st = touchRef.current;
    if (!st.active || animatingRef.current) return;
    const t = e.touches[0];
    const dx = t.clientX - st.startX;
    const dy = t.clientY - st.startY;
    st.lastX = t.clientX;

    if (!st.locked) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.1) {
        st.locked = 'h';
      } else if (Math.abs(dy) > 8) {
        st.locked = 'v';
      }
    }

    if (st.locked === 'h') {
      setDragOffsetX(dx);
    }
  };

  const handleTouchEnd = () => {
    const st = touchRef.current;
    if (!st.active) return;
    st.active = false;

    if (st.locked !== 'h') {
      setDragOffsetX(0);
      return;
    }

    const dx = st.lastX - st.startX;
    const dt = Math.max(1, Date.now() - st.startTime);
    const velocity = Math.abs(dx) / dt;

    if (Math.abs(dx) > 52 || velocity > 0.35) {
      triggerSlide(dx < 0 ? 1 : -1);
    } else {
      setAnimateTrack(true);
      setDragOffsetX(0);
      setTrackPercent(0);
      window.setTimeout(() => setAnimateTrack(false), 220);
    }
  };

  const goCurrent = () => {
    if (carPeriod === 'day') {
      setDayYear(currentYear);
      setDayMonth(currentMonth);
    } else if (carPeriod === 'month') {
      setMonthTabYear(currentYear);
    } else {
      setYearRangeEnd(Math.max(currentYear, 2026));
    }
  };

  const centerPanel = panels[1];

  return (
    <section className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 space-y-3.5">
      {/* Header & Period Buttons */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold flex items-center gap-1.5 text-slate-900 dark:text-white min-w-0 truncate">
          <Car className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="truncate">나의 차량 유지비</span>
        </h2>
        <div className="inline-flex p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0">
          {(
            [
              { id: 'day', label: '일간' },
              { id: 'month', label: '월간' },
              { id: 'year', label: '연간' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setCarPeriod(p.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                carPeriod === p.id
                  ? 'bg-white dark:bg-card-dark text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Period Navigator */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => triggerSlide(-1)}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition"
            aria-label="이전 기간"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-bold tabular-nums px-1 text-slate-900 dark:text-white">
            {centerPanel.title}
          </span>
          <button
            type="button"
            onClick={() => triggerSlide(1)}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition"
            aria-label="다음 기간"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={goCurrent}
          className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300 active:scale-95 transition"
        >
          현재
        </button>
      </div>

      {/* Swipeable 3-Panel Viewport */}
      <div
        className="overflow-hidden touch-pan-y select-none"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        <div
          className="relative w-full will-change-transform"
          style={{
            transform: `translate3d(calc(${trackPercent}% + ${dragOffsetX}px), 0, 0)`,
            transition: animateTrack
              ? 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)'
              : 'none',
          }}
        >
          {panels.map((panel, panelIdx) => {
            const panelPosClass =
              panelIdx === 0
                ? 'absolute top-0 left-0 w-full -translate-x-full'
                : panelIdx === 2
                  ? 'absolute top-0 left-0 w-full translate-x-full'
                  : 'relative w-full';

            return (
              <div key={`${carPeriod}-${panelIdx}-${panel.title}`} className={`${panelPosClass} space-y-3`}>
                {/* Summary Cards */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="min-w-0 p-2 sm:p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                    <p className="text-[10px] text-slate-400 truncate">주유비</p>
                    <AutoFitText className="text-sm font-extrabold tabular-nums mt-0.5">
                      {formatKRW(panel.fuelCost)}
                    </AutoFitText>
                  </div>
                  <div className="min-w-0 p-2 sm:p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                    <p className="text-[10px] text-slate-400 truncate">정비비</p>
                    <AutoFitText className="text-sm font-extrabold tabular-nums mt-0.5">
                      {formatKRW(panel.maintCost)}
                    </AutoFitText>
                  </div>
                  <div className="min-w-0 p-2 sm:p-2.5 rounded-xl bg-emerald-500/10">
                    <p className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold truncate">
                      총 합계
                    </p>
                    <AutoFitText className="text-sm font-extrabold tabular-nums mt-0.5 text-emerald-700 dark:text-emerald-400">
                      {formatKRW(panel.totalCarCost)}
                    </AutoFitText>
                  </div>
                </div>

                {/* Bar Chart */}
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {carPeriod === 'day'
                        ? `${panel.title} 일별 지출`
                        : carPeriod === 'month'
                          ? `${panel.title} 월별 지출`
                          : '연도별 총 지출'}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {carPeriod === 'day'
                        ? '주유 + 정비'
                        : '단위: 만원 (주유+정비)'}
                    </span>
                  </div>

                  {panel.bars.length === 0 || panel.maxAmount === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-6">
                      이 기간의 차량 지출 내역이 없습니다.
                    </p>
                  ) : (
                    <div
                      className={`flex items-end h-36 pt-5 ${
                        carPeriod === 'month' ? 'gap-0.5' : 'gap-1.5'
                      }`}
                    >
                      {panel.bars.map((bar) => {
                        const heightPct =
                          bar.amount > 0
                            ? Math.max(
                                10,
                                Math.round((bar.amount / panel.maxAmount) * 100)
                              )
                            : 0;
                        return (
                          <div
                            key={bar.key}
                            className="flex-1 min-w-0 flex flex-col items-center gap-1 h-full justify-end"
                          >
                            <span
                              className={`font-extrabold tabular-nums text-slate-700 dark:text-slate-200 whitespace-nowrap leading-none ${
                                carPeriod === 'month'
                                  ? 'text-[11px] tracking-tighter'
                                  : 'text-xs'
                              }`}
                            >
                              {formatBarValue(bar.amount, carPeriod)}
                            </span>
                            <div className="w-full flex-1 flex items-end justify-center">
                              {bar.amount > 0 ? (
                                <div
                                  className="w-full max-w-[26px] rounded-t-md bg-emerald-500/85 dark:bg-emerald-500/75 transition-all"
                                  style={{ height: `${heightPct}%` }}
                                />
                              ) : (
                                <div className="w-full max-w-[26px] h-[2px] rounded-full bg-slate-200 dark:bg-slate-700" />
                              )}
                            </div>
                            <span className="text-[10px] text-slate-400 tabular-nums whitespace-nowrap">
                              {bar.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
