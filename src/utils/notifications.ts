import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { MyLogData } from '../types';
import {
  formatKRW,
  getConsumableStatus,
  getFountainPenCleaningStatus,
  getSubscriptionDDay,
} from './format';

export async function requestNotificationPermission(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    return true;
  }
  try {
    const status = await LocalNotifications.checkPermissions();
    if (status.display === 'granted') return true;
    const req = await LocalNotifications.requestPermissions();
    return req.display === 'granted';
  } catch {
    return false;
  }
}

export async function syncLocalNotifications(data: MyLogData): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    return;
  }

  try {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map((n) => ({ id: n.id })),
      });
    }

    if (!data.settings.notificationsEnabled) {
      return;
    }

    const granted = await requestNotificationPermission();
    if (!granted) return;

    const notifications: {
      id: number;
      title: string;
      body: string;
      schedule: { at: Date };
    }[] = [];

    let nextId = 1001;
    // 내일 오전 9시 기준 알림 예약 (또는 즉시 1분 뒤 테스트 가능)
    const scheduleBase = new Date();
    scheduleBase.setHours(9, 0, 0, 0);
    if (scheduleBase.getTime() <= Date.now()) {
      scheduleBase.setDate(scheduleBase.getDate() + 1);
    }

    // 1. 만년필 세척 도래 알림
    for (const item of data.items) {
      if (item.status === 'archived') continue;
      const penStatus = getFountainPenCleaningStatus(item);
      if (penStatus.isPen && penStatus.isDue) {
        notifications.push({
          id: nextId++,
          title: `만년필 세척 권장 · ${item.name}`,
          body: `마지막 세척 후 ${penStatus.daysSince}일이 지났습니다. (권장 주기 ${penStatus.cycleDays}일)`,
          schedule: { at: new Date(scheduleBase.getTime() + nextId * 1000) },
        });
      }
    }

    // 2. 구독 갱신 D-3 알림
    for (const item of data.items) {
      if (item.status === 'archived' || item.ownershipType !== 'subscription') continue;
      const dDay = getSubscriptionDDay(item);
      if (dDay !== null && dDay <= 3) {
        const dLabel = dDay < 0 ? `D+${Math.abs(dDay)} 경과` : dDay === 0 ? '오늘 결제' : `D-${dDay}`;
        notifications.push({
          id: nextId++,
          title: `구독 결제 임박 (${dLabel}) · ${item.name}`,
          body: `${formatKRW(item.price)} 결제가 예정되어 있습니다.`,
          schedule: { at: new Date(scheduleBase.getTime() + nextId * 1000) },
        });
      }
    }

    // 3. 차량 소모품 교체 임박/초과 알림
    for (const c of data.consumables) {
      const status = getConsumableStatus(c, data.car.odometer);
      if (status.severity === 'soon' || status.severity === 'overdue') {
        notifications.push({
          id: nextId++,
          title:
            status.severity === 'overdue'
              ? `차량 소모품 교체 초과 · ${c.name}`
              : `차량 소모품 교체 임박 · ${c.name}`,
          body: `현재 교체 주기 ${status.percent}% 도달 (${data.car.name})`,
          schedule: { at: new Date(scheduleBase.getTime() + nextId * 1000) },
        });
      }
    }

    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }
  } catch (err) {
    console.warn('[MyLog] 로컬 알림 동기화 실패:', err);
  }
}
