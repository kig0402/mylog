import { MyLogData } from '../types';
import {
  formatKRW,
  getFountainPenCleaningStatus,
  getSubscriptionDDay,
} from './format';

export interface CareAlert {
  id: string;
  kind: 'pen' | 'subscription';
  targetId: string;
  title: string;
  subtitle: string;
  badgeText: string;
  severity: 'overdue' | 'soon';
  priority: number; // higher = more urgent
  actionLabel: string;
}

export function buildCareAlerts(data: MyLogData): CareAlert[] {
  const alerts: CareAlert[] = [];

  // 1. 만년필 세척 주기 초과
  for (const item of data.items) {
    if (item.status === 'archived') continue;
    const pen = getFountainPenCleaningStatus(item);
    if (pen.isPen && pen.isDue) {
      alerts.push({
        id: `alert_pen_${item.id}`,
        kind: 'pen',
        targetId: item.id,
        title: item.name,
        subtitle: `마지막 세척 후 ${pen.daysSince}일 경과 (권장 ${pen.cycleDays}일)${
          item.fountainPen?.currentInkName
            ? ` · ${item.fountainPen.currentInkName}`
            : ''
        }`,
        badgeText: '세척 권장',
        severity: pen.daysSince >= pen.cycleDays + 14 ? 'overdue' : 'soon',
        priority: 70 + Math.min(30, pen.daysSince - pen.cycleDays),
        actionLabel: '세척 완료',
      });
    }
  }

  // 2. 정기 구독 D-3 이내 임박
  for (const item of data.items) {
    if (item.status === 'archived' || item.ownershipType !== 'subscription') continue;
    const dDay = getSubscriptionDDay(item);
    if (dDay !== null && dDay <= 3) {
      const badgeText =
        dDay < 0 ? `D+${Math.abs(dDay)}` : dDay === 0 ? 'D-Day' : `D-${dDay}`;
      alerts.push({
        id: `alert_sub_${item.id}`,
        kind: 'subscription',
        targetId: item.id,
        title: item.name,
        subtitle: `결제 예정 ${formatKRW(item.price)}${
          item.subscription?.paymentMethod
            ? ` · ${item.subscription.paymentMethod}`
            : ''
        }`,
        badgeText,
        severity: dDay <= 0 ? 'overdue' : 'soon',
        priority: dDay <= 0 ? 95 - dDay : 80 + (3 - dDay) * 4,
        actionLabel: '결제 확인',
      });
    }
  }

  return alerts.sort((a, b) => b.priority - a.priority);
}
