import {
  BillingCycle,
  CarConsumable,
  FuelLog,
  MyLogItem,
} from '../types';

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(dateISO: string, days: number): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function addMonthsISO(dateISO: string, months: number): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1 + months, d || 1);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function formatDate(dateISO?: string): string {
  if (!dateISO) return '-';
  const clean = dateISO.slice(0, 10);
  return clean.replace(/-/g, '.');
}

export function formatKRW(amount: number): string {
  const rounded = Math.round(amount || 0);
  return `₩${rounded.toLocaleString('ko-KR')}`;
}

export function formatNumber(n: number): string {
  return Math.round(n || 0).toLocaleString('ko-KR');
}

export function parseLocalDate(dateISO: string): Date {
  const [y, m, d] = dateISO.slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function daysBetween(startISO: string, endISO: string): number {
  if (!startISO || !endISO) return 0;
  const start = parseLocalDate(startISO);
  const end = parseLocalDate(endISO);
  const diffMs = end.getTime() - start.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export function getItemUsageDays(item: MyLogItem): number {
  const endRef =
    item.status === 'archived' && item.archivedDate ? item.archivedDate : todayISO();
  const diff = daysBetween(item.startDate, endRef);
  return Math.max(1, diff + 1);
}

export function getSubscriptionMonthlyCost(item: MyLogItem): number {
  if (item.ownershipType !== 'subscription') return 0;
  const cycle = item.subscription?.billingCycle ?? 'monthly';
  if (cycle === 'yearly') return item.price / 12;
  if (cycle === 'custom') {
    const days = Math.max(1, item.subscription?.customCycleDays ?? 30);
    return (item.price / days) * 30;
  }
  return item.price;
}

export function getSubscriptionAnnualCost(item: MyLogItem): number {
  if (item.ownershipType !== 'subscription') return 0;
  const cycle = item.subscription?.billingCycle ?? 'monthly';
  if (cycle === 'yearly') return item.price;
  if (cycle === 'custom') {
    const days = Math.max(1, item.subscription?.customCycleDays ?? 30);
    return (item.price / days) * 365;
  }
  return item.price * 12;
}

export function getItemDailyCost(item: MyLogItem): number {
  if (item.ownershipType === 'subscription') {
    const cycle = item.subscription?.billingCycle ?? 'monthly';
    if (cycle === 'yearly') return item.price / 365;
    if (cycle === 'custom') {
      const days = Math.max(1, item.subscription?.customCycleDays ?? 30);
      return item.price / days;
    }
    return item.price / 30;
  }
  const days = getItemUsageDays(item);
  return item.price / Math.max(1, days);
}

export function getSubscriptionTotalSpend(item: MyLogItem): number {
  if (item.ownershipType !== 'subscription') return item.price;
  const days = getItemUsageDays(item);
  const cycle = item.subscription?.billingCycle ?? 'monthly';
  if (cycle === 'yearly') {
    const cycles = Math.max(1, Math.ceil(days / 365));
    return cycles * item.price;
  }
  if (cycle === 'custom') {
    const cycleDays = Math.max(1, item.subscription?.customCycleDays ?? 30);
    const cycles = Math.max(1, Math.ceil(days / cycleDays));
    return cycles * item.price;
  }
  const months = Math.max(1, Math.ceil(days / 30));
  return months * item.price;
}

export function getSubscriptionDDay(item: MyLogItem): number | null {
  if (item.ownershipType !== 'subscription' || !item.subscription?.nextBillingDate) {
    return null;
  }
  return daysBetween(todayISO(), item.subscription.nextBillingDate);
}

export function computeNextBillingDate(
  startISO: string,
  cycle: BillingCycle,
  customDays = 30
): string {
  const today = todayISO();
  let candidate = startISO || today;
  let guard = 0;
  while (candidate < today && guard < 200) {
    candidate = advanceBillingDate(candidate, cycle, customDays);
    guard++;
  }
  if (candidate === startISO && startISO <= today) {
    candidate = advanceBillingDate(candidate, cycle, customDays);
  }
  return candidate;
}

export function advanceBillingDate(
  currentISO: string,
  cycle: BillingCycle,
  customDays = 30
): string {
  if (cycle === 'yearly') return addMonthsISO(currentISO, 12);
  if (cycle === 'custom') return addDaysISO(currentISO, Math.max(1, customDays));
  return addMonthsISO(currentISO, 1);
}

export function getFountainPenCleaningStatus(item: MyLogItem): {
  isPen: boolean;
  isDue: boolean;
  daysSince: number;
  cycleDays: number;
} {
  const pen = item.fountainPen;
  if (!pen || item.category !== '만년필') {
    return { isPen: false, isDue: false, daysSince: 0, cycleDays: 30 };
  }
  const cycleDays = Math.max(1, pen.cleaningCycleDays || 30);
  const refDate = pen.lastCleanedDate || pen.inkedDate || item.startDate;
  const daysSince = Math.max(0, daysBetween(refDate, todayISO()));
  return {
    isPen: true,
    isDue: item.status !== 'archived' && daysSince >= cycleDays,
    daysSince,
    cycleDays,
  };
}

export interface ConsumableStatus {
  ratio: number; // 0 ~ 1+ (e.g., 0.85 = 85%)
  percent: number; // 0 ~ 100+
  basis: 'distance' | 'time' | 'none';
  distanceRatio: number | null;
  timeRatio: number | null;
  remainingKm: number | null;
  remainingDays: number | null;
  severity: 'normal' | 'soon' | 'overdue';
}

export function getConsumableStatus(
  c: CarConsumable,
  currentOdometer: number
): ConsumableStatus {
  let distanceRatio: number | null = null;
  let remainingKm: number | null = null;

  if (c.intervalKm && c.intervalKm > 0) {
    const driven = Math.max(0, currentOdometer - (c.lastReplacedOdometer || 0));
    distanceRatio = driven / c.intervalKm;
    remainingKm = c.intervalKm - driven;
  }

  let timeRatio: number | null = null;
  let remainingDays: number | null = null;

  if (c.intervalMonths && c.intervalMonths > 0 && c.lastReplacedDate) {
    const totalDays = Math.round(c.intervalMonths * 30.4375);
    const elapsedDays = Math.max(0, daysBetween(c.lastReplacedDate, todayISO()));
    timeRatio = elapsedDays / totalDays;
    remainingDays = totalDays - elapsedDays;
  }

  let ratio = 0;
  let basis: 'distance' | 'time' | 'none' = 'none';

  if (distanceRatio !== null && timeRatio !== null) {
    if (distanceRatio >= timeRatio) {
      ratio = distanceRatio;
      basis = 'distance';
    } else {
      ratio = timeRatio;
      basis = 'time';
    }
  } else if (distanceRatio !== null) {
    ratio = distanceRatio;
    basis = 'distance';
  } else if (timeRatio !== null) {
    ratio = timeRatio;
    basis = 'time';
  }

  const percent = Math.round(ratio * 100);
  let severity: 'normal' | 'soon' | 'overdue' = 'normal';
  if (ratio >= 1) severity = 'overdue';
  else if (ratio >= 0.85) severity = 'soon';

  return {
    ratio,
    percent,
    basis,
    distanceRatio,
    timeRatio,
    remainingKm,
    remainingDays,
    severity,
  };
}

export interface FuelEfficiencyResult {
  byId: Record<string, number | null>;
  averageKmPerL: number | null;
  recentSegments: { id: string; date: string; kmPerL: number }[];
}

export function computeFuelEfficiencies(logs: FuelLog[]): FuelEfficiencyResult {
  const sortedAsc = [...logs].sort((a, b) => {
    if (a.odometer !== b.odometer) return a.odometer - b.odometer;
    return a.date.localeCompare(b.date);
  });

  const byId: Record<string, number | null> = {};
  const segments: { id: string; date: string; kmPerL: number }[] = [];
  let totalDist = 0;
  let totalLiters = 0;

  for (let i = 0; i < sortedAsc.length; i++) {
    const curr = sortedAsc[i];
    if (i === 0) {
      byId[curr.id] = null;
      continue;
    }
    const prev = sortedAsc[i - 1];
    const dist = curr.odometer - prev.odometer;
    if (dist > 0 && curr.liters > 0) {
      const eff = dist / curr.liters;
      byId[curr.id] = eff;
      segments.push({ id: curr.id, date: curr.date, kmPerL: eff });
      totalDist += dist;
      totalLiters += curr.liters;
    } else {
      byId[curr.id] = null;
    }
  }

  return {
    byId,
    averageKmPerL: totalLiters > 0 ? totalDist / totalLiters : null,
    recentSegments: segments.slice(-8),
  };
}
