export type OwnershipType = 'physical' | 'subscription' | 'digital';

export type ItemStatus = 'active' | 'stored' | 'repair' | 'archived';

export type BillingCycle = 'monthly' | 'yearly' | 'custom';

export type ThemeMode = 'system' | 'light' | 'dark';

export type FontScale = 'sm' | 'md' | 'lg';

export type MainTab = 'inventory' | 'calendar' | 'care' | 'stats';

export interface BadgeConfig {
  emoji: string;
  color: string; // Tailwind or hex color key
}

export interface FountainPenDetails {
  nibSize: string; // EF, F, M, B, BB, Stub, 기타
  currentInkName: string;
  inkColorTag: string; // hex color
  inkedDate: string; // YYYY-MM-DD
  lastCleanedDate: string; // YYYY-MM-DD
  cleaningCycleDays: number; // default 30
  pairingMemo: string; // 펜·잉크·종이 궁합 한 줄 메모
}

export interface ElectronicsDetails {
  batteryStatus: string; // 예: "92%", "양호"
  conditionNotes: string; // 보관 상태 및 외관 특이사항
  warrantyExpiryDate: string; // YYYY-MM-DD
}

export interface GeneralGoodsDetails {
  consumableCycle: string; // 예: "이어팁 6개월", "리필심 3개월"
  careNotes: string;
  tags: string[];
}

export interface SubscriptionDetails {
  billingCycle: BillingCycle;
  customCycleDays?: number;
  nextBillingDate: string; // YYYY-MM-DD
  paymentMethod: string; // 카드/계좌 메모
  autoRenew: boolean;
  manageUrl: string;
}

export interface DigitalDetails {
  accountEmail: string;
  platform: string; // 구글플레이, 웹 등
  licenseMemo: string;
}

export interface TimelineEntry {
  id: string;
  date: string; // YYYY-MM-DD
  type: 'cleaning' | 'ink' | 'check' | 'price' | 'archive' | 'note';
  content: string;
  createdAt: number;
}

export interface MyLogItem {
  id: string;
  ownershipType: OwnershipType;
  name: string;
  category: string;
  thumbnailBase64?: string;
  badge: BadgeConfig;
  startDate: string; // YYYY-MM-DD (구입일 또는 구독 시작일)
  price: number; // KRW
  status: ItemStatus;
  archivedDate?: string; // YYYY-MM-DD (졸업/해지일)
  memo: string;

  // 조건부 확장 필드
  fountainPen?: FountainPenDetails;
  electronics?: ElectronicsDetails;
  generalGoods?: GeneralGoodsDetails;
  subscription?: SubscriptionDetails;
  digital?: DigitalDetails;

  timeline: TimelineEntry[];
  createdAt: number;
  updatedAt: number;
}

export interface CarProfile {
  name: string;
  purchaseDate?: string; // YYYY-MM-DD (차량 구입/등록일)
  odometer: number; // km
  odometerUpdatedDate?: string; // YYYY-MM-DD (주행거리 기준일)
  updatedAt: number;
}

export interface CarConsumable {
  id: string;
  name: string;
  intervalKm?: number; // undefined면 기간 기준만 사용
  intervalMonths?: number; // undefined면 거리 기준만 사용
  lastReplacedDate: string; // YYYY-MM-DD
  lastReplacedOdometer: number; // km
  memo?: string;
}

export interface FuelLog {
  id: string;
  date: string; // YYYY-MM-DD
  stationName: string;
  totalCost: number; // KRW
  pricePerLiter: number; // KRW/L
  liters: number; // 자동 계산
  odometer: number; // km
  memo: string;
  createdAt: number;
}

export interface MaintenanceLog {
  id: string;
  date: string; // YYYY-MM-DD
  shopName: string;
  items: string[]; // 점검/교체 항목명 리스트
  totalCost: number; // KRW
  odometer: number; // km
  memo: string;
  createdAt: number;
}

export interface AppSettings {
  theme: ThemeMode;
  fontScale?: FontScale;
  notificationsEnabled: boolean;
  categories: string[];
  /** '도서' 카테고리 1회성 자동 추가 마이그레이션 완료 여부 (이후 사용자가 삭제한 카테고리를 되살리지 않기 위함) */
  bookCategoryMigrated?: boolean;
  /** 매월 1일 자동 백업(Download/MyLog 덮어쓰기) 스위치 — 값이 없으면 기본 ON */
  monthlyAutoBackup?: boolean;
}

export interface MyLogData {
  version: number;
  items: MyLogItem[];
  car: CarProfile;
  consumables: CarConsumable[];
  fuelLogs: FuelLog[];
  maintenanceLogs: MaintenanceLog[];
  settings: AppSettings;
  updatedAt: number;
}

export type SyncStatus = 'local' | 'connecting' | 'synced' | 'offline' | 'error';
