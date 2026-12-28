import React, { useRef, useState } from 'react';
import { Camera, ImageOff, X } from 'lucide-react';
import {
  BillingCycle,
  ItemStatus,
  MyLogItem,
  OwnershipType,
} from '../../types';
import { useApp } from '../../context/AppContext';
import {
  computeNextBillingDate,
  todayISO,
  uid,
} from '../../utils/format';
import { compressImageToBase64 } from '../../utils/image';
import {
  BADGE_COLORS,
  BADGE_EMOJIS,
  CATEGORY_DEFAULT_BADGES,
  INK_COLOR_PRESETS,
} from '../../utils/sampleData';
import { BadgeDisplay, BadgeIconGlyph } from '../BadgeDisplay';

interface ItemFormModalProps {
  open: boolean;
  initialItem?: MyLogItem | null;
  onClose: () => void;
}

export const ItemFormModal: React.FC<ItemFormModalProps> = ({
  open,
  initialItem,
  onClose,
}) => {
  const { data, upsertItem, showToast } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);

  const [ownershipType, setOwnershipType] = useState<OwnershipType>(
    initialItem?.ownershipType ?? 'physical'
  );
  const [name, setName] = useState(initialItem?.name ?? '');
  const initialCategory =
    initialItem?.category ?? data.settings.categories[0] ?? '기타';
  const [category, setCategory] = useState(initialCategory);
  const [thumbnailBase64, setThumbnailBase64] = useState<string | undefined>(
    initialItem?.thumbnailBase64
  );
  const [imageSizeKB, setImageSizeKB] = useState<number | null>(null);
  // 사용자가 배지를 직접 고르기 전까지는 카테고리에 맞는 기본 배지를 자동 적용
  const [badgeTouched, setBadgeTouched] = useState(Boolean(initialItem));
  const [badgeEmoji, setBadgeEmoji] = useState(
    initialItem?.badge?.emoji ??
      CATEGORY_DEFAULT_BADGES[initialCategory]?.emoji ??
      '✨'
  );
  const [badgeColor, setBadgeColor] = useState(
    initialItem?.badge?.color ??
      CATEGORY_DEFAULT_BADGES[initialCategory]?.color ??
      'blue'
  );
  const [startDate, setStartDate] = useState(initialItem?.startDate ?? todayISO());
  const [price, setPrice] = useState(initialItem ? String(initialItem.price) : '');
  const [status, setStatus] = useState<ItemStatus>(initialItem?.status ?? 'active');
  const [memo, setMemo] = useState(initialItem?.memo ?? '');

  // Fountain pen fields
  const [nibSize, setNibSize] = useState(initialItem?.fountainPen?.nibSize ?? 'F');
  const [currentInkName, setCurrentInkName] = useState(
    initialItem?.fountainPen?.currentInkName ?? ''
  );
  const [inkColorTag, setInkColorTag] = useState(
    initialItem?.fountainPen?.inkColorTag ?? '#1E3A5F'
  );
  const [inkedDate, setInkedDate] = useState(
    initialItem?.fountainPen?.inkedDate ?? todayISO()
  );
  const [lastCleanedDate, setLastCleanedDate] = useState(
    initialItem?.fountainPen?.lastCleanedDate ?? todayISO()
  );
  const [cleaningCycleDays, setCleaningCycleDays] = useState(
    String(initialItem?.fountainPen?.cleaningCycleDays ?? 30)
  );
  const [pairingMemo, setPairingMemo] = useState(
    initialItem?.fountainPen?.pairingMemo ?? ''
  );

  // Electronics fields
  const [batteryStatus, setBatteryStatus] = useState(
    initialItem?.electronics?.batteryStatus ?? ''
  );
  const [conditionNotes, setConditionNotes] = useState(
    initialItem?.electronics?.conditionNotes ?? ''
  );
  const [warrantyExpiryDate, setWarrantyExpiryDate] = useState(
    initialItem?.electronics?.warrantyExpiryDate ?? ''
  );

  // General goods fields
  const [consumableCycle, setConsumableCycle] = useState(
    initialItem?.generalGoods?.consumableCycle ?? ''
  );
  const [careNotes, setCareNotes] = useState(
    initialItem?.generalGoods?.careNotes ?? ''
  );
  const [tagsText, setTagsText] = useState(
    initialItem?.generalGoods?.tags?.join(', ') ?? ''
  );

  // Subscription fields
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    initialItem?.subscription?.billingCycle ?? 'monthly'
  );
  const [customCycleDays, setCustomCycleDays] = useState(
    String(initialItem?.subscription?.customCycleDays ?? 30)
  );
  const [nextBillingDate, setNextBillingDate] = useState(
    initialItem?.subscription?.nextBillingDate ??
      computeNextBillingDate(startDate, 'monthly')
  );
  const [paymentMethod, setPaymentMethod] = useState(
    initialItem?.subscription?.paymentMethod ?? ''
  );
  const [autoRenew, setAutoRenew] = useState(
    initialItem?.subscription?.autoRenew ?? true
  );
  const [manageUrl, setManageUrl] = useState(
    initialItem?.subscription?.manageUrl ?? ''
  );

  // Digital fields
  const [accountEmail, setAccountEmail] = useState(
    initialItem?.digital?.accountEmail ?? ''
  );
  const [platform, setPlatform] = useState(initialItem?.digital?.platform ?? '');
  const [licenseMemo, setLicenseMemo] = useState(
    initialItem?.digital?.licenseMemo ?? ''
  );

  if (!open) return null;

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await compressImageToBase64(file, 360, 0.65);
      setThumbnailBase64(res.base64);
      setImageSizeKB(res.sizeKB);
      showToast(`섬네일 자동 압축 완료 (${res.sizeKB}KB)`);
    } catch {
      showToast('이미지 처리 중 오류가 발생했습니다.');
    } finally {
      e.target.value = '';
    }
  };

  const handleCycleChange = (nextCycle: BillingCycle) => {
    setBillingCycle(nextCycle);
    setNextBillingDate(
      computeNextBillingDate(startDate, nextCycle, Number(customCycleDays) || 30)
    );
  };

  const handleCategoryChange = (nextCategory: string) => {
    setCategory(nextCategory);
    if (badgeTouched) return;
    const preset = CATEGORY_DEFAULT_BADGES[nextCategory];
    if (preset) {
      setBadgeEmoji(preset.emoji);
      setBadgeColor(preset.color);
      return;
    }
    // 도서처럼 기본 배지가 있는 카테고리에서 빠져나오면 원래 기본값으로 되돌림
    const wasAutoPreset = Object.values(CATEGORY_DEFAULT_BADGES).some(
      (b) => b.emoji === badgeEmoji && b.color === badgeColor
    );
    if (wasAutoPreset) {
      setBadgeEmoji('✨');
      setBadgeColor('blue');
    }
  };

  const buildAndSaveItem = (toastMsg: string) => {
    const numericPrice = Math.max(0, Number(price.replace(/,/g, '')) || 0);
    const now = Date.now();

    const item: MyLogItem = {
      id: initialItem?.id ?? uid('item'),
      ownershipType,
      name: name.trim(),
      category,
      thumbnailBase64,
      badge: { emoji: badgeEmoji, color: badgeColor },
      startDate,
      price: numericPrice,
      status,
      archivedDate:
        status === 'archived'
          ? initialItem?.archivedDate || todayISO()
          : undefined,
      memo: memo.trim(),
      timeline: initialItem?.timeline ?? [],
      createdAt: initialItem?.createdAt ?? now,
      updatedAt: now,
    };

    if (ownershipType === 'physical' && category === '만년필') {
      item.fountainPen = {
        nibSize,
        currentInkName: currentInkName.trim(),
        inkColorTag,
        inkedDate,
        lastCleanedDate,
        cleaningCycleDays: Math.max(1, Number(cleaningCycleDays) || 30),
        pairingMemo: pairingMemo.trim(),
      };
    } else if (ownershipType === 'physical' && category === '전자기기') {
      item.electronics = {
        batteryStatus: batteryStatus.trim(),
        conditionNotes: conditionNotes.trim(),
        warrantyExpiryDate,
      };
    } else if (ownershipType === 'physical') {
      item.generalGoods = {
        consumableCycle: consumableCycle.trim(),
        careNotes: careNotes.trim(),
        tags: tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };
    } else if (ownershipType === 'subscription') {
      item.subscription = {
        billingCycle,
        customCycleDays:
          billingCycle === 'custom'
            ? Math.max(1, Number(customCycleDays) || 30)
            : undefined,
        nextBillingDate,
        paymentMethod: paymentMethod.trim(),
        autoRenew,
        manageUrl: manageUrl.trim(),
      };
    } else if (ownershipType === 'digital') {
      item.digital = {
        accountEmail: accountEmail.trim(),
        platform: platform.trim(),
        licenseMemo: licenseMemo.trim(),
      };
    }

    upsertItem(item);
    showToast(toastMsg);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('항목 이름을 입력해 주세요.');
      return;
    }
    buildAndSaveItem(
      initialItem ? '항목이 수정되었습니다.' : '새 항목이 등록되었습니다.'
    );
    onClose();
  };

  const handleBackdropClose = () => {
    if (name.trim()) {
      buildAndSaveItem('자동 저장되었습니다.');
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={handleBackdropClose}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] flex flex-col bg-surface-light dark:bg-surface-dark rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-white dark:bg-card-dark border-b border-slate-200/80 dark:border-slate-800">
          <h2 className="text-base font-bold">
            {initialItem ? '항목 수정' : '새 항목 등록'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-4 space-y-4 safe-bottom">
          {/* 1. 소유 유형 선택 */}
          <div className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 space-y-3">
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
              소유 유형
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'physical', label: '실물 애장품' },
                  { id: 'subscription', label: '정기 구독' },
                  { id: 'digital', label: '무형·디지털' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setOwnershipType(t.id);
                    if (t.id === 'subscription' && !initialItem) {
                      handleCategoryChange(
                        data.settings.categories.includes('OTT/콘텐츠')
                          ? 'OTT/콘텐츠'
                          : data.settings.categories[0] || '기타'
                      );
                    }
                  }}
                  className={`py-2.5 rounded-xl text-xs font-semibold border transition ${
                    ownershipType === t.id
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. 섬네일 / 아이콘 배지 */}
          <div className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                섬네일 사진 또는 아이콘 배지
              </span>
              {imageSizeKB !== null && thumbnailBase64 && (
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                  압축됨 · {imageSizeKB}KB
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <BadgeDisplay
                thumbnailBase64={thumbnailBase64}
                badge={{ emoji: badgeEmoji, color: badgeColor }}
                name={name || '미리보기'}
                size="lg"
              />
              <div className="flex-1 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  <Camera className="w-4 h-4" />
                  사진 업로드
                </button>
                {thumbnailBase64 && (
                  <button
                    type="button"
                    onClick={() => {
                      setThumbnailBase64(undefined);
                      setImageSizeKB(null);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-semibold"
                  >
                    <ImageOff className="w-4 h-4" />
                    사진 제거
                  </button>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </div>
            </div>

            {!thumbnailBase64 && (
              <div className="space-y-2.5 pt-1">
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  {BADGE_COLORS.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => {
                        setBadgeColor(c.key);
                        setBadgeTouched(true);
                      }}
                      className={`w-7 h-7 rounded-full shrink-0 border-2 transition ${
                        badgeColor === c.key
                          ? 'border-slate-900 dark:border-white scale-110'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c.hex }}
                      aria-label={c.key}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {BADGE_EMOJIS.map((em) => {
                    const label =
                      em === 'icon:watch'
                        ? '손목시계'
                        : em === 'icon:ereader'
                          ? '이북리더기'
                          : em === 'icon:diary'
                            ? '다이어리'
                            : em;
                    return (
                      <button
                        key={em}
                        type="button"
                        onClick={() => {
                          setBadgeEmoji(em);
                          setBadgeTouched(true);
                        }}
                        title={label}
                        aria-label={label}
                        className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center text-base transition ${
                          badgeEmoji === em
                            ? 'bg-blue-600/15 text-blue-600 dark:text-blue-400 ring-2 ring-blue-500'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <BadgeIconGlyph value={em} className="w-5 h-5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 3. 공통 필드 */}
          <div className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                이름 *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="예: 파이로트 커스텀 823, 유튜브 프리미엄"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  세부 카테고리
                </label>
                <select
                  value={category}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:outline-none"
                >
                  {data.settings.categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  상태
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ItemStatus)}
                  className="w-full px-3 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:outline-none"
                >
                  <option value="active">
                    {ownershipType === 'subscription' ? '구독 중' : '사용 중'}
                  </option>
                  <option value="stored">보관 중</option>
                  <option value="repair">수리 중</option>
                  <option value="archived">
                    {ownershipType === 'subscription' ? '해지 완료' : '졸업'}
                  </option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  {ownershipType === 'subscription' ? '구독 시작일' : '구입일'}
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    if (ownershipType === 'subscription') {
                      setNextBillingDate(
                        computeNextBillingDate(
                          e.target.value,
                          billingCycle,
                          Number(customCycleDays) || 30
                        )
                      );
                    }
                  }}
                  className="w-full px-3 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  {ownershipType === 'subscription' ? '결제 금액 (₩)' : '구매 가격 (₩)'}
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                메모
              </label>
              <textarea
                rows={2}
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="간단한 특이사항이나 구입처 등을 기록하세요"
                className="w-full px-3.5 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:outline-none"
              />
            </div>
          </div>

          {/* 4. 동적 확장 필드: 만년필 */}
          {ownershipType === 'physical' && category === '만년필' && (
            <div className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-amber-500/30 space-y-3">
              <h3 className="text-xs font-bold text-amber-700 dark:text-amber-400">
                🖋️ 만년필 상세 관리
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">닙 굵기</label>
                  <select
                    value={nibSize}
                    onChange={(e) => setNibSize(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                  >
                    {['EF', 'F', 'FM', 'M', 'B', 'BB', 'Stub', '기타'].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    세척 권장 주기 (일)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={cleaningCycleDays}
                    onChange={(e) => setCleaningCycleDays(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  현재 펜입 잉크명
                </label>
                <input
                  type="text"
                  value={currentInkName}
                  onChange={(e) => setCurrentInkName(e.target.value)}
                  placeholder="예: 이로시주쿠 츠키요"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1.5">
                  잉크 색상 태그
                </label>
                <div className="flex gap-2 flex-wrap">
                  {INK_COLOR_PRESETS.map((ink) => (
                    <button
                      key={ink.hex}
                      type="button"
                      onClick={() => setInkColorTag(ink.hex)}
                      title={ink.name}
                      className={`w-6 h-6 rounded-full border-2 ${
                        inkColorTag === ink.hex
                          ? 'border-slate-900 dark:border-white scale-110'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: ink.hex }}
                    />
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">펜입일</label>
                  <input
                    type="date"
                    value={inkedDate}
                    onChange={(e) => setInkedDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">마지막 세척일</label>
                  <input
                    type="date"
                    value={lastCleanedDate}
                    onChange={(e) => setLastCleanedDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  펜·잉크·종이 궁합 한 줄 메모
                </label>
                <input
                  type="text"
                  value={pairingMemo}
                  onChange={(e) => setPairingMemo(e.target.value)}
                  placeholder="예: 미도리 MD 노트에서 적테 발색 우수"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>
          )}

          {/* 4. 동적 확장 필드: 전자기기 */}
          {ownershipType === 'physical' && category === '전자기기' && (
            <div className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-blue-500/30 space-y-3">
              <h3 className="text-xs font-bold text-blue-600 dark:text-blue-400">
                📱 전자기기 상세 관리
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    배터리 상태 (% / 체감)
                  </label>
                  <input
                    type="text"
                    value={batteryStatus}
                    onChange={(e) => setBatteryStatus(e.target.value)}
                    placeholder="예: 95% (양호)"
                    className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    보증 만료일
                  </label>
                  <input
                    type="date"
                    value={warrantyExpiryDate}
                    onChange={(e) => setWarrantyExpiryDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  보관 상태 및 외관 특이사항
                </label>
                <input
                  type="text"
                  value={conditionNotes}
                  onChange={(e) => setConditionNotes(e.target.value)}
                  placeholder="예: 무흠집, 풀박스 보관"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>
          )}

          {/* 4. 동적 확장 필드: 음향·문구·기타 실물 */}
          {ownershipType === 'physical' &&
            category !== '만년필' &&
            category !== '전자기기' && (
              <div className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/80 dark:border-slate-700 space-y-3">
                <h3 className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  🎧 소모품 · 관리 메모
                </h3>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    소모품 교체 주기 (이어팁, 리필심 등)
                  </label>
                  <input
                    type="text"
                    value={consumableCycle}
                    onChange={(e) => setConsumableCycle(e.target.value)}
                    placeholder="예: 이어팁 6개월"
                    className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    관리 주의사항
                  </label>
                  <input
                    type="text"
                    value={careNotes}
                    onChange={(e) => setCareNotes(e.target.value)}
                    placeholder="예: 습기 주의, 전용 파우치 보관"
                    className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    자유 태그 (쉼표로 구분)
                  </label>
                  <input
                    type="text"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="예: 노캔, 출퇴근, 애장품"
                    className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>
            )}

          {/* 4. 동적 확장 필드: 정기 구독 */}
          {ownershipType === 'subscription' && (
            <div className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-rose-500/30 space-y-3">
              <h3 className="text-xs font-bold text-rose-600 dark:text-rose-400">
                🔄 정기 구독 상세
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'monthly', label: '월간' },
                    { id: 'yearly', label: '연간' },
                    { id: 'custom', label: '직접(일)' },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleCycleChange(c.id)}
                    className={`py-2 rounded-xl text-xs font-semibold border ${
                      billingCycle === c.id
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              {billingCycle === 'custom' && (
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    결제 주기 (일 단위)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={customCycleDays}
                    onChange={(e) => setCustomCycleDays(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 tabular-nums"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    다음 결제일
                  </label>
                  <input
                    type="date"
                    value={nextBillingDate}
                    onChange={(e) => setNextBillingDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    결제 수단
                  </label>
                  <input
                    type="text"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    placeholder="예: 현대카드 Zero"
                    className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  해지 / 관리 URL
                </label>
                <input
                  type="url"
                  value={manageUrl}
                  onChange={(e) => setManageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <label className="flex items-center justify-between pt-1 cursor-pointer">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  자동 갱신 사용
                </span>
                <input
                  type="checkbox"
                  checked={autoRenew}
                  onChange={(e) => setAutoRenew(e.target.checked)}
                  className="w-4 h-4 accent-blue-600 rounded"
                />
              </label>
            </div>
          )}

          {/* 4. 동적 확장 필드: 무형·디지털 */}
          {ownershipType === 'digital' && (
            <div className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-teal-500/30 space-y-3">
              <h3 className="text-xs font-bold text-teal-600 dark:text-teal-400">
                ☁️ 무형·디지털 상품 상세
              </h3>
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  가입 계정 (이메일)
                </label>
                <input
                  type="email"
                  value={accountEmail}
                  onChange={(e) => setAccountEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    구매 플랫폼
                  </label>
                  <input
                    type="text"
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    placeholder="구글플레이, 웹 등"
                    className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    라이선스 메모
                  </label>
                  <input
                    type="text"
                    value={licenseMemo}
                    onChange={(e) => setLicenseMemo(e.target.value)}
                    placeholder="영구 라이선스 등"
                    className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm active:scale-[0.99] transition"
          >
            {initialItem ? '수정 내용 저장' : '보관함에 등록'}
          </button>
        </form>
      </div>
    </div>
  );
};
