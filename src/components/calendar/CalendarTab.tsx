import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  addDaysISO,
  addMonthsISO,
  formatDate,
  formatKRW,
  formatNumber,
  todayISO,
} from '../../utils/format';

export type CalendarFilterMode = 'all' | 'record' | 'car' | 'upcoming';

export interface CalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  subtitle: string;
  badge: string;
  category: 'record' | 'car' | 'upcoming';
  color: 'blue' | 'rose' | 'emerald' | 'amber' | 'slate';
  targetTab: 'inventory' | 'car';
  itemId?: string;
}

interface CalendarTabProps {
  onOpenItem: (itemId: string) => void;
  onGoCar: () => void;
  todaySignal?: number;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const BADGE_STYLE: Record<CalendarEvent['color'], string> = {
  blue: 'bg-blue-500/15 text-blue-700 dark:text-blue-300',
  rose: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
  emerald: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  amber: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  slate: 'bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300',
};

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

function buildCalendarCells(year: number, month: number) {
  const firstDay = new Date(year, month - 1, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, month, 0).getDate();

  const cells: { dateISO: string | null; dayNum: number | null }[] = [];
  for (let i = 0; i < startWeekday; i++) {
    cells.push({ dateISO: null, dayNum: null });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ dateISO: iso, dayNum: d });
  }
  return cells;
}

const FILTER_LABELS: Record<CalendarFilterMode, string> = {
  all: '전체',
  record: '기록',
  car: '차계부',
  upcoming: '향후',
};

export const CalendarTab: React.FC<CalendarTabProps> = ({
  onOpenItem,
  onGoCar,
  todaySignal = 0,
}) => {
  const { data } = useApp();
  const today = todayISO();

  const [viewYear, setViewYear] = useState(() => Number(today.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => Number(today.slice(5, 7))); // 1~12
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [filterMode, setFilterMode] = useState<CalendarFilterMode>('all');
  const [viewScope, setViewScope] = useState<'month' | 'day'>('month');

  // 3-panel continuous swipe state (matches LifeStamp / HaruTodo feel)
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

  const allEvents = useMemo<CalendarEvent[]>(() => {
    const events: CalendarEvent[] = [];

    // 1. 보관함(소유물) 기록 + 향후 예정
    for (const item of data.items) {
      if (item.startDate) {
        events.push({
          id: `start_${item.id}`,
          date: item.startDate,
          title: item.name,
          subtitle: `${item.category} · ${formatKRW(item.price)}`,
          badge: item.ownershipType === 'subscription' ? '구독 시작' : '구입',
          category: 'record',
          color: 'blue',
          targetTab: 'inventory',
          itemId: item.id,
        });
      }

      if (item.status === 'archived' && item.archivedDate) {
        events.push({
          id: `arch_${item.id}`,
          date: item.archivedDate,
          title: item.name,
          subtitle:
            item.ownershipType === 'subscription'
              ? '구독 해지 완료'
              : '졸업·폐기 처리',
          badge: item.ownershipType === 'subscription' ? '해지' : '졸업',
          category: 'record',
          color: 'slate',
          targetTab: 'inventory',
          itemId: item.id,
        });
      }

      // 정기 구독 다음 결제 예정일
      if (
        item.ownershipType === 'subscription' &&
        item.status !== 'archived' &&
        item.subscription?.nextBillingDate
      ) {
        events.push({
          id: `sub_next_${item.id}`,
          date: item.subscription.nextBillingDate,
          title: item.name,
          subtitle: `결제 예정 ${formatKRW(item.price)}${
            item.subscription.paymentMethod
              ? ` · ${item.subscription.paymentMethod}`
              : ''
          }`,
          badge: '결제 예정',
          category: 'upcoming',
          color: 'rose',
          targetTab: 'inventory',
          itemId: item.id,
        });
      }

      // 전자기기 보증 만료 예정일
      if (item.electronics?.warrantyExpiryDate) {
        events.push({
          id: `warranty_${item.id}`,
          date: item.electronics.warrantyExpiryDate,
          title: `${item.name} 보증 만료`,
          subtitle: item.category,
          badge: '보증 만료',
          category:
            item.electronics.warrantyExpiryDate >= today ? 'upcoming' : 'record',
          color: 'amber',
          targetTab: 'inventory',
          itemId: item.id,
        });
      }

      // 만년필 세척 예정일
      if (
        item.fountainPen &&
        item.category === '만년필' &&
        item.status !== 'archived'
      ) {
        const refDate =
          item.fountainPen.lastCleanedDate ||
          item.fountainPen.inkedDate ||
          item.startDate;
        if (refDate) {
          const nextClean = addDaysISO(
            refDate,
            Math.max(1, item.fountainPen.cleaningCycleDays || 30)
          );
          events.push({
            id: `pen_next_${item.id}`,
            date: nextClean,
            title: `${item.name} 세척 예정`,
            subtitle: `주기 ${item.fountainPen.cleaningCycleDays || 30}일`,
            badge: '세척 예정',
            category: 'upcoming',
            color: 'amber',
            targetTab: 'inventory',
            itemId: item.id,
          });
        }
      }

      // 생애주기 타임라인 모든 이력
      for (const tl of item.timeline) {
        if (!tl.date) continue;
        events.push({
          id: `tl_${item.id}_${tl.id}`,
          date: tl.date,
          title: item.name,
          subtitle: tl.content,
          badge: '이력',
          category: 'record',
          color: 'blue',
          targetTab: 'inventory',
          itemId: item.id,
        });
      }
    }

    // 2. 차계부 기록 (차량 구입일 · 주유 · 정비 · 소모품 교체)
    if (data.car.purchaseDate) {
      events.push({
        id: 'car_purchase',
        date: data.car.purchaseDate,
        title: `${data.car.name} 구입(등록)`,
        subtitle: '차량 등록 기준일',
        badge: '차량 구입',
        category: 'car',
        color: 'emerald',
        targetTab: 'car',
      });
    }

    for (const f of data.fuelLogs) {
      if (!f.date) continue;
      events.push({
        id: `fuel_${f.id}`,
        date: f.date,
        title: `${f.stationName} 주유`,
        subtitle: `${formatKRW(f.totalCost)}${
          f.liters > 0 ? ` · ${f.liters.toFixed(1)}L` : ''
        } (${formatNumber(f.odometer)}km)`,
        badge: '주유',
        category: 'car',
        color: 'emerald',
        targetTab: 'car',
      });
    }

    for (const m of data.maintenanceLogs) {
      if (!m.date) continue;
      events.push({
        id: `maint_${m.id}`,
        date: m.date,
        title: `${m.shopName} · ${m.items.join(', ')}`,
        subtitle: `${formatKRW(m.totalCost)} (${formatNumber(m.odometer)}km)`,
        badge: '정비',
        category: 'car',
        color: 'emerald',
        targetTab: 'car',
      });
    }

    for (const c of data.consumables) {
      if (c.lastReplacedDate) {
        events.push({
          id: `cons_last_${c.id}`,
          date: c.lastReplacedDate,
          title: `${c.name} 교체`,
          subtitle: `${data.car.name} · ${formatNumber(c.lastReplacedOdometer)}km`,
          badge: '소모품 교체',
          category: 'car',
          color: 'emerald',
          targetTab: 'car',
        });

        if (c.intervalMonths && c.intervalMonths > 0) {
          const nextDate = addMonthsISO(c.lastReplacedDate, c.intervalMonths);
          events.push({
            id: `cons_next_${c.id}`,
            date: nextDate,
            title: `${c.name} 교체 예정`,
            subtitle: `${data.car.name} · 주기 ${c.intervalMonths}개월${
              c.intervalKm ? ` / ${formatNumber(c.intervalKm)}km` : ''
            }`,
            badge: '교체 예정',
            category: 'upcoming',
            color: 'amber',
            targetTab: 'car',
          });
        }
      }
    }

    return events.filter((ev) => {
      if (filterMode === 'all') return true;
      return ev.category === filterMode;
    });
  }, [data, filterMode, today]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of allEvents) {
      const key = ev.date.slice(0, 10);
      const arr = map.get(key) || [];
      arr.push(ev);
      map.set(key, arr);
    }
    return map;
  }, [allEvents]);

  const panels = useMemo(
    () => [
      shiftYearMonth(viewYear, viewMonth, -1),
      { year: viewYear, month: viewMonth },
      shiftYearMonth(viewYear, viewMonth, 1),
    ],
    [viewYear, viewMonth]
  );

  const monthPrefix = `${viewYear}-${String(viewMonth).padStart(2, '0')}`;

  const monthEvents = useMemo(() => {
    const list = allEvents.filter((e) => e.date.startsWith(monthPrefix));
    return [...list].sort((a, b) => a.date.localeCompare(b.date));
  }, [allEvents, monthPrefix]);

  const selectedDayEvents = eventsByDate.get(selectedDate) || [];
  const displayedEvents = viewScope === 'month' ? monthEvents : selectedDayEvents;

  const moveMonth = (delta: number) => {
    const next = shiftYearMonth(viewYear, viewMonth, delta);
    setViewYear(next.year);
    setViewMonth(next.month);
    setViewScope('month');

    const nextPrefix = `${next.year}-${String(next.month).padStart(2, '0')}`;
    if (today.startsWith(nextPrefix)) {
      setSelectedDate(today);
    } else {
      setSelectedDate(`${nextPrefix}-01`);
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
      moveMonth(delta);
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

  const goToday = () => {
    setViewYear(Number(today.slice(0, 4)));
    setViewMonth(Number(today.slice(5, 7)));
    setSelectedDate(today);
    setViewScope('month');
  };

  useEffect(() => {
    if (todaySignal > 0) {
      goToday();
    }
  }, [todaySignal]);

  return (
    <div className="space-y-4">
      {/* Desktop Header */}
      <div className="hidden md:flex items-center justify-between pb-1">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            캘린더
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            구입·졸업·주유·정비 이력과 향후 소모품·구독 예정일을 월간으로 확인하세요
          </p>
        </div>
      </div>

      {/* Filter Row: 전체 / 기록 / 차계부 / 향후 */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {(['all', 'record', 'car', 'upcoming'] as CalendarFilterMode[]).map(
            (id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setFilterMode(id);
                  setViewScope('month');
                }}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition whitespace-nowrap ${
                  filterMode === id
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'bg-white dark:bg-card-dark text-slate-500 dark:text-slate-400 border border-slate-200/80 dark:border-slate-800'
                }`}
              >
                {FILTER_LABELS[id]}
              </button>
            )
          )}
        </div>
        <span className="text-[11px] text-slate-400 tabular-nums whitespace-nowrap">
          이번 달 {monthEvents.length}건
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Monthly Calendar Card with Continuous 3-Panel Swipe */}
        <section className="lg:col-span-7 bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 space-y-3">
          {/* Month Navigator */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => triggerSlide(-1)}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition"
                aria-label="이전 달"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h3 className="text-base font-bold tabular-nums px-1 text-slate-900 dark:text-white">
                {viewYear}.{String(viewMonth).padStart(2, '0')}
              </h3>
              <button
                type="button"
                onClick={() => triggerSlide(1)}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition"
                aria-label="다음 달"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={goToday}
              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 active:scale-95 transition"
            >
              오늘
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 text-center text-[11px] font-semibold">
            {WEEKDAYS.map((w, i) => (
              <div
                key={w}
                className={`py-1 ${
                  i === 0
                    ? 'text-rose-500'
                    : i === 6
                      ? 'text-blue-500'
                      : 'text-slate-400'
                }`}
              >
                {w}
              </div>
            ))}
          </div>

          {/* Swipeable 3-Panel Calendar Viewport */}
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
              {panels.map(({ year, month }, panelIdx) => {
                const panelPosClass =
                  panelIdx === 0
                    ? 'absolute top-0 left-0 w-full -translate-x-full'
                    : panelIdx === 2
                      ? 'absolute top-0 left-0 w-full translate-x-full'
                      : 'relative w-full';
                const cells = buildCalendarCells(year, month);

                return (
                  <div key={`panel-${year}-${month}`} className={panelPosClass}>
                    <div className="grid grid-cols-7 gap-1">
                      {cells.map((cell, idx) => {
                        if (!cell.dateISO || !cell.dayNum) {
                          return (
                            <div
                              key={`empty-${year}-${month}-${idx}`}
                              className="min-h-[62px] md:min-h-[72px]"
                            />
                          );
                        }
                        const dayEvents = eventsByDate.get(cell.dateISO) || [];
                        const isToday = cell.dateISO === today;
                        const isSelected =
                          viewScope === 'day' && cell.dateISO === selectedDate;
                        const dow = idx % 7;

                        const uniqueBadges: {
                          label: string;
                          color: CalendarEvent['color'];
                        }[] = [];
                        const seenBadges = new Set<string>();
                        for (const ev of dayEvents) {
                          const label = ev.badge.replace(/\s+/g, '');
                          if (!seenBadges.has(label)) {
                            seenBadges.add(label);
                            uniqueBadges.push({ label, color: ev.color });
                          }
                        }

                        return (
                          <button
                            key={cell.dateISO}
                            type="button"
                            onClick={() => {
                              setSelectedDate(cell.dateISO!);
                              setViewScope('day');
                            }}
                            className={`min-h-[62px] md:min-h-[72px] rounded-xl flex flex-col items-center justify-start pt-1.5 pb-1 transition relative ${
                              isSelected
                                ? 'bg-blue-600 text-white shadow-sm'
                                : isToday
                                  ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold'
                                  : 'hover:bg-slate-100 dark:hover:bg-slate-800/80'
                            }`}
                          >
                            <span
                              className={`text-xs tabular-nums leading-none ${
                                isSelected
                                  ? 'font-bold text-white'
                                  : dow === 0
                                    ? 'text-rose-500 font-medium'
                                    : dow === 6
                                      ? 'text-blue-500 font-medium'
                                      : 'text-slate-700 dark:text-slate-200 font-medium'
                              }`}
                            >
                              {cell.dayNum}
                            </span>

                            {uniqueBadges.length > 0 && (
                              <div className="w-full px-0.5 mt-1 flex flex-col items-center gap-0.5">
                                {uniqueBadges.slice(0, 2).map((b) => (
                                  <span
                                    key={b.label}
                                    className={`max-w-full truncate px-1 py-[1px] rounded text-[9px] leading-tight font-semibold ${
                                      isSelected
                                        ? 'bg-white/20 text-white'
                                        : BADGE_STYLE[b.color]
                                    }`}
                                  >
                                    {b.label}
                                  </span>
                                ))}
                                {uniqueBadges.length > 2 && (
                                  <span
                                    className={`text-[8px] leading-none font-semibold ${
                                      isSelected
                                        ? 'text-white/80'
                                        : 'text-slate-400'
                                    }`}
                                  >
                                    +{uniqueBadges.length - 2}
                                  </span>
                                )}
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              보관함·이력
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              차계부
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              구독 결제 예정
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              소모품·세척 예정
            </span>
          </div>
        </section>

        {/* Bottom Panel: 해당 월 목록 현황 또는 선택한 날짜 이력 */}
        <section className="lg:col-span-5 bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold flex items-center gap-1.5 text-slate-900 dark:text-white tabular-nums min-w-0 truncate">
              <CalendarIcon className="w-4 h-4 text-blue-500 shrink-0" />
              <span className="truncate">
                {viewScope === 'month'
                  ? `${viewYear}.${String(viewMonth).padStart(2, '0')} ${FILTER_LABELS[filterMode]} 현황`
                  : formatDate(selectedDate)}
              </span>
            </h3>
            <div className="flex items-center gap-2 shrink-0">
              {viewScope === 'day' && (
                <button
                  type="button"
                  onClick={() => setViewScope('month')}
                  className="text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  월 전체 보기
                </button>
              )}
              <span className="text-xs text-slate-400 tabular-nums">
                {displayedEvents.length}건
              </span>
            </div>
          </div>

          {displayedEvents.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">
              {viewScope === 'month'
                ? '이 달에 해당하는 일정이나 기록이 없습니다.'
                : '선택한 날짜에 등록된 일정이나 기록이 없습니다.'}
            </p>
          ) : (
            <div className="space-y-2">
              {displayedEvents.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => {
                    if (ev.targetTab === 'inventory' && ev.itemId) {
                      onOpenItem(ev.itemId);
                    } else {
                      onGoCar();
                    }
                  }}
                  className="w-full text-left p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 transition space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${BADGE_STYLE[ev.color]}`}
                      >
                        {ev.badge}
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {ev.title}
                      </span>
                    </div>
                    {viewScope === 'month' && (
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums shrink-0">
                        {formatDate(ev.date).slice(5)}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {ev.subtitle}
                  </p>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
