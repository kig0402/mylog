import { CarConsumable, MyLogData } from '../types';
import { addDaysISO, addMonthsISO, todayISO } from './format';

export const BOOK_CATEGORY = '도서';

/** 독서로그 앱 (도서 카테고리 상세 화면 링크) */
export const READING_LOG_URL = 'https://kig0402.github.io/readinglog/';

/** 왓챠피디아 (도서 카테고리 상세 화면 링크) */
export const WATCHAPEDIA_URL = 'https://pedia.watcha.com/ko';

/** 왓챠피디아 검색 링크 — 책 제목이 있으면 검색 결과로, 없으면 왓챠피디아 홈으로 연결 */
export function getWatchaPediaUrl(name?: string | null): string {
  const query = (name ?? '').trim();
  if (!query) return WATCHAPEDIA_URL;
  return `${WATCHAPEDIA_URL}/search?query=${encodeURIComponent(query)}`;
}

export const DEFAULT_CATEGORIES = [
  '만년필',
  '시계',
  '전자기기',
  '음향·문구',
  BOOK_CATEGORY,
  'OTT/콘텐츠',
  'AI/생산성',
  '기타',
];

/** 카테고리를 새로 고를 때 자동으로 제안하는 기본 배지 (사용자가 직접 배지를 고르지 않았을 때만 적용) */
export const CATEGORY_DEFAULT_BADGES: Record<
  string,
  { emoji: string; color: string }
> = {
  [BOOK_CATEGORY]: { emoji: '📚', color: 'indigo' },
};

export const BADGE_COLORS = [
  { key: 'slate', bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-700 dark:text-slate-200', hex: '#475569' },
  { key: 'blue', bg: 'bg-blue-100 dark:bg-blue-950/70', text: 'text-blue-700 dark:text-blue-300', hex: '#2563EB' },
  { key: 'indigo', bg: 'bg-indigo-100 dark:bg-indigo-950/70', text: 'text-indigo-700 dark:text-indigo-300', hex: '#4F46E5' },
  { key: 'emerald', bg: 'bg-emerald-100 dark:bg-emerald-950/70', text: 'text-emerald-700 dark:text-emerald-300', hex: '#059669' },
  { key: 'amber', bg: 'bg-amber-100 dark:bg-amber-950/70', text: 'text-amber-700 dark:text-amber-300', hex: '#D97706' },
  { key: 'rose', bg: 'bg-rose-100 dark:bg-rose-950/70', text: 'text-rose-700 dark:text-rose-300', hex: '#E11D48' },
  { key: 'purple', bg: 'bg-purple-100 dark:bg-purple-950/70', text: 'text-purple-700 dark:text-purple-300', hex: '#7C3AED' },
  { key: 'teal', bg: 'bg-teal-100 dark:bg-teal-950/70', text: 'text-teal-700 dark:text-teal-300', hex: '#0D9488' },
];

export const BADGE_EMOJIS = [
  'icon:watch', 'icon:ereader', 'icon:diary',
  '🖋️', '📱', '💻', '🎧', '⌚', '📖', '📔', '📒', '📷', '⌨️', '📓',
  '🎬', '🎵', '🤖', '☁️', '📚', '🎮', '☕', '🎒',
  '🔑', '🚗', '💡', '✨',
];

export const INK_COLOR_PRESETS = [
  { name: '블루블랙', hex: '#1E3A5F' },
  { name: '미드나잇 블루', hex: '#1D4ED8' },
  { name: '딥 블랙', hex: '#18181B' },
  { name: '버건디', hex: '#881337' },
  { name: '포레스트 그린', hex: '#14532D' },
  { name: '세피아 브라운', hex: '#78350F' },
  { name: '바이올렛', hex: '#5B21B6' },
  { name: '틸', hex: '#115E59' },
];

export function createDefaultConsumables(baseOdometer = 0, baseDate = todayISO()): CarConsumable[] {
  return [
    {
      id: 'cons_engine_oil',
      name: '엔진오일·필터',
      intervalKm: 10000,
      intervalMonths: 12,
      lastReplacedDate: baseDate,
      lastReplacedOdometer: baseOdometer,
    },
    {
      id: 'cons_ac_filter',
      name: '에어컨 필터',
      intervalKm: 10000,
      intervalMonths: 6,
      lastReplacedDate: baseDate,
      lastReplacedOdometer: baseOdometer,
    },
    {
      id: 'cons_brake_oil',
      name: '브레이크 오일',
      intervalKm: 40000,
      intervalMonths: 24,
      lastReplacedDate: baseDate,
      lastReplacedOdometer: baseOdometer,
    },
    {
      id: 'cons_mission_oil',
      name: '미션오일',
      intervalKm: 80000,
      intervalMonths: 60,
      lastReplacedDate: baseDate,
      lastReplacedOdometer: baseOdometer,
    },
    {
      id: 'cons_tire_rotation',
      name: '타이어 위치교환',
      intervalKm: 10000,
      intervalMonths: 12,
      lastReplacedDate: baseDate,
      lastReplacedOdometer: baseOdometer,
    },
    {
      id: 'cons_tire_replace',
      name: '타이어 교체',
      intervalKm: 50000,
      intervalMonths: 48,
      lastReplacedDate: baseDate,
      lastReplacedOdometer: baseOdometer,
    },
    {
      id: 'cons_battery',
      name: '배터리',
      intervalMonths: 36,
      lastReplacedDate: baseDate,
      lastReplacedOdometer: baseOdometer,
    },
    {
      id: 'cons_wiper',
      name: '와이퍼',
      intervalMonths: 6,
      lastReplacedDate: baseDate,
      lastReplacedOdometer: baseOdometer,
    },
    {
      id: 'cons_coolant',
      name: '냉각수',
      intervalKm: 40000,
      intervalMonths: 24,
      lastReplacedDate: baseDate,
      lastReplacedOdometer: baseOdometer,
    },
  ];
}

export function createEmptyData(): MyLogData {
  return {
    version: 1,
    items: [],
    car: {
      name: '내 자동차',
      purchaseDate: todayISO(),
      odometer: 0,
      odometerUpdatedDate: todayISO(),
      updatedAt: Date.now(),
    },
    consumables: createDefaultConsumables(0, todayISO()),
    fuelLogs: [],
    maintenanceLogs: [],
    settings: {
      theme: 'system',
      fontScale: 'md',
      notificationsEnabled: true,
      categories: [...DEFAULT_CATEGORIES],
      bookCategoryMigrated: true,
    },
    updatedAt: Date.now(),
  };
}

export function createSampleData(): MyLogData {
  const today = todayISO();
  const now = Date.now();

  return {
    version: 1,
    items: [
      {
        id: 'sample_pen_1',
        ownershipType: 'physical',
        name: '파이로트 커스텀 823 앰버',
        category: '만년필',
        badge: { emoji: '🖋️', color: 'amber' },
        startDate: addDaysISO(today, -420),
        price: 390000,
        status: 'active',
        memo: '플런저 필러 대용량 잉크 저장. 장문 필기용 최애 만년필.',
        fountainPen: {
          nibSize: 'F',
          currentInkName: '이로시주쿠 츠키요',
          inkColorTag: '#1E3A5F',
          inkedDate: addDaysISO(today, -36),
          lastCleanedDate: addDaysISO(today, -36),
          cleaningCycleDays: 30,
          pairingMemo: '미도리 MD 노트에서 츠키요 적테가 은은하게 살아남',
        },
        timeline: [
          {
            id: 'tl_pen_1',
            date: addDaysISO(today, -36),
            type: 'ink',
            content: '세척 후 이로시주쿠 츠키요 펜입 완료',
            createdAt: now - 36 * 86400000,
          },
          {
            id: 'tl_pen_2',
            date: addDaysISO(today, -120),
            type: 'cleaning',
            content: '미온수 3회 플러싱 및 닙 정렬 점검',
            createdAt: now - 120 * 86400000,
          },
        ],
        createdAt: now - 420 * 86400000,
        updatedAt: now - 36 * 86400000,
      },
      {
        id: 'sample_elec_1',
        ownershipType: 'physical',
        name: '갤럭시 S25 울트라 512GB',
        category: '전자기기',
        badge: { emoji: '📱', color: 'blue' },
        startDate: addDaysISO(today, -245),
        price: 1698400,
        status: 'active',
        memo: '티타늄 실버블루. 정품 반사방지 필름 부착.',
        electronics: {
          batteryStatus: '98% (최상)',
          conditionNotes: '외관 무흠집, 슬림 케이스 상시 장착',
          warrantyExpiryDate: addDaysISO(today, 485),
        },
        timeline: [
          {
            id: 'tl_elec_1',
            date: addDaysISO(today, -60),
            type: 'check',
            content: '삼성 멤버스 자가진단 배터리 정상 확인',
            createdAt: now - 60 * 86400000,
          },
        ],
        createdAt: now - 245 * 86400000,
        updatedAt: now - 60 * 86400000,
      },
      {
        id: 'sample_audio_1',
        ownershipType: 'physical',
        name: '소니 WH-1000XM5',
        category: '음향·문구',
        badge: { emoji: '🎧', color: 'slate' },
        startDate: addDaysISO(today, -590),
        price: 449000,
        status: 'active',
        memo: '출퇴근 및 카페 집중용 노이즈캔슬링 헤드폰.',
        generalGoods: {
          consumableCycle: '이어패드 18개월',
          careNotes: '여름철 사용 후 마른 천으로 이어패드 닦아 보관',
          tags: ['노캔', '출퇴근', '블루투스'],
        },
        timeline: [
          {
            id: 'tl_audio_1',
            date: addDaysISO(today, -90),
            type: 'note',
            content: '정품 이어패드 새 제품으로 교체',
            createdAt: now - 90 * 86400000,
          },
        ],
        createdAt: now - 590 * 86400000,
        updatedAt: now - 90 * 86400000,
      },
      {
        id: 'sample_sub_1',
        ownershipType: 'subscription',
        name: '유튜브 프리미엄',
        category: 'OTT/콘텐츠',
        badge: { emoji: '🎬', color: 'rose' },
        startDate: addDaysISO(today, -310),
        price: 14900,
        status: 'active',
        memo: '유튜브 뮤직 포함, 광고 제거 필수 구독.',
        subscription: {
          billingCycle: 'monthly',
          nextBillingDate: addDaysISO(today, 2),
          paymentMethod: '현대카드 Zero',
          autoRenew: true,
          manageUrl: 'https://www.youtube.com/paid_memberships',
        },
        timeline: [
          {
            id: 'tl_sub_1',
            date: addDaysISO(today, -150),
            type: 'price',
            content: '월 요금 ₩10,450 → ₩14,900 인상 반영',
            createdAt: now - 150 * 86400000,
          },
        ],
        createdAt: now - 310 * 86400000,
        updatedAt: now - 28 * 86400000,
      },
      {
        id: 'sample_sub_2',
        ownershipType: 'subscription',
        name: 'ChatGPT Plus',
        category: 'AI/생산성',
        badge: { emoji: '🤖', color: 'emerald' },
        startDate: addDaysISO(today, -195),
        price: 29000,
        status: 'active',
        memo: '업무 리서치 및 코딩 보조용.',
        subscription: {
          billingCycle: 'monthly',
          nextBillingDate: addDaysISO(today, 11),
          paymentMethod: '신한 트래블체크',
          autoRenew: true,
          manageUrl: 'https://chatgpt.com/#settings/Subscription',
        },
        timeline: [],
        createdAt: now - 195 * 86400000,
        updatedAt: now - 19 * 86400000,
      },
      {
        id: 'sample_sub_3',
        ownershipType: 'subscription',
        name: '구글 원 2TB (연간)',
        category: 'AI/생산성',
        badge: { emoji: '☁️', color: 'indigo' },
        startDate: addDaysISO(today, -210),
        price: 119000,
        status: 'active',
        memo: '사진 원본 백업 및 구글 드라이브 통합 용량.',
        subscription: {
          billingCycle: 'yearly',
          nextBillingDate: addDaysISO(today, 155),
          paymentMethod: '삼성 iD 카드',
          autoRenew: true,
          manageUrl: 'https://one.google.com/settings',
        },
        timeline: [],
        createdAt: now - 210 * 86400000,
        updatedAt: now - 210 * 86400000,
      },
      {
        id: 'sample_dig_1',
        ownershipType: 'digital',
        name: 'GoodNotes 6 평생 이용권',
        category: 'AI/생산성',
        badge: { emoji: '📓', color: 'teal' },
        startDate: addDaysISO(today, -280),
        price: 44000,
        status: 'active',
        memo: 'PDF 필기 및 회의록 정리용 영구 라이선스.',
        digital: {
          accountEmail: 'mylog.user@gmail.com',
          platform: 'Google Play / Web',
          licenseMemo: '영구 소장(One-time purchase)',
        },
        timeline: [],
        createdAt: now - 280 * 86400000,
        updatedAt: now - 280 * 86400000,
      },
      {
        id: 'sample_arch_1',
        ownershipType: 'physical',
        name: '라미 사파리 차콜 F닙',
        category: '만년필',
        badge: { emoji: '🖋️', color: 'slate' },
        startDate: addDaysISO(today, -820),
        price: 38000,
        status: 'archived',
        archivedDate: addDaysISO(today, -110),
        memo: '입문용으로 오래 쓰고 지인에게 선물하며 졸업.',
        fountainPen: {
          nibSize: 'F',
          currentInkName: '세척 보관',
          inkColorTag: '#18181B',
          inkedDate: addDaysISO(today, -120),
          lastCleanedDate: addDaysISO(today, -110),
          cleaningCycleDays: 30,
          pairingMemo: '탄탄한 필기감, 입문용 교과서',
        },
        timeline: [
          {
            id: 'tl_arch_1',
            date: addDaysISO(today, -110),
            type: 'archive',
            content: '완전 세척 후 지인 선물로 졸업 처리',
            createdAt: now - 110 * 86400000,
          },
        ],
        createdAt: now - 820 * 86400000,
        updatedAt: now - 110 * 86400000,
      },
    ],
    car: {
      name: '더 뉴 아반떼 하이브리드',
      purchaseDate: addMonthsISO(today, -28),
      odometer: 48620,
      odometerUpdatedDate: addDaysISO(today, -2),
      updatedAt: now,
    },
    consumables: [
      {
        id: 'cons_engine_oil',
        name: '엔진오일·필터',
        intervalKm: 10000,
        intervalMonths: 12,
        lastReplacedDate: addMonthsISO(today, -10),
        lastReplacedOdometer: 39400,
      },
      {
        id: 'cons_ac_filter',
        name: '에어컨 필터',
        intervalKm: 10000,
        intervalMonths: 6,
        lastReplacedDate: addMonthsISO(today, -7),
        lastReplacedOdometer: 42100,
      },
      {
        id: 'cons_brake_oil',
        name: '브레이크 오일',
        intervalKm: 40000,
        intervalMonths: 24,
        lastReplacedDate: addMonthsISO(today, -14),
        lastReplacedOdometer: 32000,
      },
      {
        id: 'cons_mission_oil',
        name: '미션오일',
        intervalKm: 80000,
        intervalMonths: 60,
        lastReplacedDate: addMonthsISO(today, -28),
        lastReplacedOdometer: 1000,
      },
      {
        id: 'cons_tire_rotation',
        name: '타이어 위치교환',
        intervalKm: 10000,
        intervalMonths: 12,
        lastReplacedDate: addMonthsISO(today, -8),
        lastReplacedOdometer: 41200,
      },
      {
        id: 'cons_tire_replace',
        name: '타이어 교체',
        intervalKm: 50000,
        intervalMonths: 48,
        lastReplacedDate: addMonthsISO(today, -28),
        lastReplacedOdometer: 1000,
      },
      {
        id: 'cons_battery',
        name: '배터리',
        intervalMonths: 36,
        lastReplacedDate: addMonthsISO(today, -24),
        lastReplacedOdometer: 12000,
      },
      {
        id: 'cons_wiper',
        name: '와이퍼',
        intervalMonths: 6,
        lastReplacedDate: addMonthsISO(today, -5),
        lastReplacedOdometer: 43800,
      },
      {
        id: 'cons_coolant',
        name: '냉각수',
        intervalKm: 40000,
        intervalMonths: 24,
        lastReplacedDate: addMonthsISO(today, -14),
        lastReplacedOdometer: 32000,
      },
    ],
    fuelLogs: [
      {
        id: 'fuel_1',
        date: addDaysISO(today, -45),
        stationName: 'GS칼텍스 판교셀프',
        totalCost: 58000,
        pricePerLiter: 1640,
        liters: 35.37,
        odometer: 46580,
        memo: '고속도로 주행 전 가득 주유',
        createdAt: now - 45 * 86400000,
      },
      {
        id: 'fuel_2',
        date: addDaysISO(today, -29),
        stationName: 'SK에너지 분당중앙',
        totalCost: 55000,
        pricePerLiter: 1625,
        liters: 33.85,
        odometer: 47240,
        memo: '시내 출퇴근 위주',
        createdAt: now - 29 * 86400000,
      },
      {
        id: 'fuel_3',
        date: addDaysISO(today, -14),
        stationName: 'S-OIL 수지셀프',
        totalCost: 60000,
        pricePerLiter: 1635,
        liters: 36.7,
        odometer: 47960,
        memo: '주말 나들이 왕복 포함',
        createdAt: now - 14 * 86400000,
      },
      {
        id: 'fuel_4',
        date: addDaysISO(today, -2),
        stationName: 'GS칼텍스 판교셀프',
        totalCost: 54000,
        pricePerLiter: 1650,
        liters: 32.73,
        odometer: 48620,
        memo: '겨울철 예열로 연비 소폭 하락',
        createdAt: now - 2 * 86400000,
      },
    ],
    maintenanceLogs: [
      {
        id: 'maint_1',
        date: addMonthsISO(today, -10),
        shopName: '블루핸즈 분당서현점',
        items: ['엔진오일·필터', '하부 점검'],
        totalCost: 118000,
        odometer: 39400,
        memo: '합성유 0W-20 교체, 브레이크 패드 잔량 70% 양호',
        createdAt: now - 300 * 86400000,
      },
      {
        id: 'maint_2',
        date: addMonthsISO(today, -7),
        shopName: '자가 정비',
        items: ['에어컨 필터'],
        totalCost: 16500,
        odometer: 42100,
        memo: 'PM2.5 활성탄 필터 직접 교체',
        createdAt: now - 210 * 86400000,
      },
      {
        id: 'maint_3',
        date: addMonthsISO(today, -5),
        shopName: '자가 정비',
        items: ['와이퍼'],
        totalCost: 24000,
        odometer: 43800,
        memo: '보쉬 에어로트윈 교체',
        createdAt: now - 150 * 86400000,
      },
    ],
    settings: {
      theme: 'system',
      fontScale: 'md',
      notificationsEnabled: true,
      categories: [...DEFAULT_CATEGORIES],
      bookCategoryMigrated: true,
    },
    updatedAt: now,
  };
}
