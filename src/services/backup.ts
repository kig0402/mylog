import { Capacitor, registerPlugin } from '@capacitor/core';
import { MyLogData } from '../types';

/**
 * 매월 1일 자동 백업 (Download/MyLog/ 덮어쓰기)
 *
 * - Android 앱(APK)에서는 네이티브 브리지(window.MyLogNative.saveBackup)가
 *   Download/MyLog/mylog-latest-backup.json 으로 항상 최신 1벌만 덮어쓰기 저장한다.
 * - 브리지가 없는 브라우저/구 APK에서는 자동 백업을 건너뛰고,
 *   설정의 [지금 JSON 덮어쓰기 백업] 버튼을 누를 때만 일반 파일 다운로드로 폴백한다.
 * - 실제 자산/구독/기록(아이템·주유·정비 이력)이 1건 이상일 때만 백업해
 *   빈 데이터로 기존 백업을 덮어쓰는 사고를 막는다.
 */

export const BACKUP_FOLDER = 'Download/MyLog';
export const BACKUP_FILENAME = 'mylog-latest-backup.json';
export const BACKUP_PATH = `${BACKUP_FOLDER}/${BACKUP_FILENAME}`;
export const AUTO_BACKUP_TOAST = `매월 1일 자동 백업 완료 · ${BACKUP_PATH}`;

export const LAST_AUTO_BACKUP_MONTH_KEY = 'lastAutoBackupMonth';
export const LAST_AUTO_BACKUP_AT_KEY = 'lastAutoBackupAt';

interface MyLogNativeBridge {
  saveBackup?: (folder: string, fileName: string, json: string) => boolean;
}

/** Capacitor 네이티브 플러그인(plugins/mylog-native-backup, @CapacitorPlugin(name="MyLogNative")) */
interface MyLogNativePlugin {
  saveBackup(options: {
    folder: string;
    filename: string;
    json: string;
  }): Promise<{ ok: boolean }>;
}

const MyLogNativeCapacitorPlugin = registerPlugin<MyLogNativePlugin>('MyLogNative');

declare global {
  interface Window {
    MyLogNative?: MyLogNativeBridge;
  }
}

/** 웹뷰에 직접 주입된 동기 브리지(window.MyLogNative)가 있는지 (테스트 목·직접 주입형 APK) */
export function hasDirectBackupBridge(): boolean {
  if (typeof window === 'undefined') return false;
  const bridge = window.MyLogNative;
  return !!bridge && typeof bridge.saveBackup === 'function';
}

/** Capacitor 네이티브 플러그인 MyLogNative 가 등록되어 있는지 (Android APK) */
export function hasCapacitorBackupPlugin(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('MyLogNative');
  } catch {
    return false;
  }
}

/** Android 앱(APK)의 Download/MyLog 덮어쓰기 브리지가 연결되어 있는지 */
export function hasNativeBackupBridge(): boolean {
  return hasDirectBackupBridge() || hasCapacitorBackupPlugin();
}

/** Asia/Seoul 기준 현재 연월(YYYY-MM) — 매월 1일 자동 백업 중복 방지 키 */
export function seoulYearMonth(date: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Seoul',
      year: 'numeric',
      month: '2-digit',
    }).formatToParts(date);
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    if (year && month) return `${year}-${month}`;
  } catch {
    // Intl timeZone 미지원 환경 폴백: UTC+9 고정 오프셋
  }
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const y = kst.getUTCFullYear();
  const m = String(kst.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getLastAutoBackupMonth(): string {
  try {
    return localStorage.getItem(LAST_AUTO_BACKUP_MONTH_KEY) || '';
  } catch {
    return '';
  }
}

export function getLastAutoBackupAt(): string {
  try {
    return localStorage.getItem(LAST_AUTO_BACKUP_AT_KEY) || '';
  } catch {
    return '';
  }
}

export function markAutoBackupDone(ym: string, iso: string): void {
  try {
    localStorage.setItem(LAST_AUTO_BACKUP_MONTH_KEY, ym);
    localStorage.setItem(LAST_AUTO_BACKUP_AT_KEY, iso);
  } catch {
    // 저장소 접근 불가 시 조용히 무시(다음 실행에서 다시 시도)
  }
}

/** 설정 › 매월 1일 자동 백업 스위치 (기본 ON: 값이 없으면 켜진 것으로 본다) */
export function isAutoBackupEnabled(data: MyLogData | null | undefined): boolean {
  return data?.settings?.monthlyAutoBackup !== false;
}

/**
 * 실제 자산/구독/기록이 1건 이상 있는지.
 * 차량 소모품 기본 목록(createDefaultConsumables)은 빈 데이터에도 들어 있으므로 세지 않는다.
 */
export function hasBackupContent(data: MyLogData | null | undefined): boolean {
  if (!data) return false;
  const items = Array.isArray(data.items) ? data.items.length : 0;
  const fuelLogs = Array.isArray(data.fuelLogs) ? data.fuelLogs.length : 0;
  const maintenanceLogs = Array.isArray(data.maintenanceLogs)
    ? data.maintenanceLogs.length
    : 0;
  return items + fuelLogs + maintenanceLogs > 0;
}

export function serializeBackup(data: MyLogData): string {
  return JSON.stringify(data, null, 2);
}

/** 네이티브 브리지로 Download/MyLog/mylog-latest-backup.json 덮어쓰기 저장 */
export async function writeNativeBackup(data: MyLogData): Promise<boolean> {
  const folder = BACKUP_FOLDER;
  const filename = BACKUP_FILENAME;
  const json = serializeBackup(data);
  // 1) 웹뷰 직접 주입 브리지(동기) — 있으면 우선 사용
  if (hasDirectBackupBridge()) {
    try {
      const result = window.MyLogNative!.saveBackup!(folder, filename, json);
      return result === true || (result as unknown) === 'true';
    } catch (err) {
      console.warn('[MyLog] 직접 브리지 백업 저장 오류:', err);
      return false;
    }
  }
  // 2) Capacitor 네이티브 플러그인(비동기) — Android APK 기본 경로
  if (hasCapacitorBackupPlugin()) {
    try {
      const ret = await MyLogNativeCapacitorPlugin.saveBackup({
        folder,
        filename,
        json,
      });
      return !!ret && ret.ok === true;
    } catch (err) {
      console.warn('[MyLog] 네이티브 플러그인 백업 저장 오류:', err);
      return false;
    }
  }
  return false;
}

/** 브라우저/구 APK 폴백: 일반 파일 다운로드로 mylog-latest-backup.json 저장 */
export function triggerWebBackupDownload(data: MyLogData): void {
  const blob = new Blob([serializeBackup(data)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = BACKUP_FILENAME;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** 최근 자동 백업 일시 표시용 (Asia/Seoul, 예: 2027. 01. 01. 17:35) */
export function formatSeoulStamp(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('ko-KR', {
      timeZone: 'Asia/Seoul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(d);
  } catch {
    return d.toLocaleString();
  }
}
