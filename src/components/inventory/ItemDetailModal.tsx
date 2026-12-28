import React, { useEffect, useState } from 'react';
import {
  Archive,
  BookOpen,
  CheckCircle2,
  Clapperboard,
  Droplets,
  Edit3,
  ExternalLink,
  Pencil,
  PenTool,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { MyLogItem, TimelineEntry } from '../../types';
import { useApp } from '../../context/AppContext';
import {
  formatDate,
  formatKRW,
  getFountainPenCleaningStatus,
  getItemDailyCost,
  getItemUsageDays,
  getSubscriptionAnnualCost,
  getSubscriptionDDay,
  getSubscriptionMonthlyCost,
  getSubscriptionTotalSpend,
  todayISO,
} from '../../utils/format';
import {
  BOOK_CATEGORY,
  getWatchaPediaUrl,
  INK_COLOR_PRESETS,
  READING_LOG_URL,
} from '../../utils/sampleData';
import { BadgeDisplay } from '../BadgeDisplay';
import { ConfirmDialog } from '../ConfirmDialog';

interface ItemDetailModalProps {
  item: MyLogItem | null;
  onClose: () => void;
  onEdit: (item: MyLogItem) => void;
}

const TL_LABELS: Record<TimelineEntry['type'], string> = {
  cleaning: '세척',
  ink: '잉크',
  check: '점검',
  price: '요금',
  archive: '졸업·해지',
  note: '메모',
};

const TL_TYPES: TimelineEntry['type'][] = [
  'note',
  'cleaning',
  'ink',
  'check',
  'price',
  'archive',
];

export const ItemDetailModal: React.FC<ItemDetailModalProps> = ({
  item,
  onClose,
  onEdit,
}) => {
  const {
    addTimelineEntry,
    updateTimelineEntry,
    deleteTimelineEntry,
    markPenCleaned,
    changePenInk,
    confirmSubscriptionPayment,
    archiveItem,
    reactivateItem,
    deleteItem,
  } = useApp();

  const [newLogText, setNewLogText] = useState('');
  const [newLogDate, setNewLogDate] = useState(todayISO());
  const [newLogType, setNewLogType] = useState<TimelineEntry['type']>('note');

  // 타임라인 이력 인라인 편집
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editType, setEditType] = useState<TimelineEntry['type']>('note');
  const [editContent, setEditContent] = useState('');

  const [showInkEditor, setShowInkEditor] = useState(false);
  const [inkName, setInkName] = useState(item?.fountainPen?.currentInkName ?? '');
  const [inkColor, setInkColor] = useState(
    item?.fountainPen?.inkColorTag ?? '#1E3A5F'
  );

  const [showArchivePrompt, setShowArchivePrompt] = useState(false);
  const [archiveNote, setArchiveNote] = useState('');
  const [pendingDelete, setPendingDelete] = useState<
    | { kind: 'item' }
    | { kind: 'timeline'; entryId: string; content: string }
    | null
  >(null);

  const handleCloseWithAutoSave = () => {
    if (item) {
      if (editingEntryId && editDate && editContent.trim()) {
        updateTimelineEntry(item.id, editingEntryId, {
          date: editDate,
          type: editType,
          content: editContent.trim(),
        });
      }
      setEditingEntryId(null);
      if (newLogText.trim()) {
        addTimelineEntry(item.id, {
          date: newLogDate,
          type: newLogType,
          content: newLogText.trim(),
        });
        setNewLogText('');
      }
      if (showInkEditor && inkName.trim()) {
        changePenInk(item.id, inkName.trim(), inkColor);
        setShowInkEditor(false);
      }
    }
    onClose();
  };

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleCloseWithAutoSave();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // 다른 항목을 열면 진행 중이던 편집 상태 초기화
  const itemId = item?.id ?? null;
  useEffect(() => {
    setEditingEntryId(null);
  }, [itemId]);

  if (!item) return null;

  const isSub = item.ownershipType === 'subscription';
  const isArchived = item.status === 'archived';
  const isBook = (item.category || '').trim() === BOOK_CATEGORY;
  const days = getItemUsageDays(item);
  const dailyCost = getItemDailyCost(item);
  const dDay = getSubscriptionDDay(item);
  const penStatus = getFountainPenCleaningStatus(item);

  const handleAddLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLogText.trim()) return;
    addTimelineEntry(item.id, {
      date: newLogDate,
      type: newLogType,
      content: newLogText.trim(),
    });
    setNewLogText('');
  };

  const startEditTimeline = (tl: TimelineEntry) => {
    setEditingEntryId(tl.id);
    setEditDate(tl.date);
    setEditType(tl.type);
    setEditContent(tl.content);
  };

  const cancelEditTimeline = () => {
    setEditingEntryId(null);
    setEditDate('');
    setEditType('note');
    setEditContent('');
  };

  const canSaveEdit = editContent.trim().length > 0 && editDate.length > 0;

  const handleEditSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!editingEntryId || !canSaveEdit) return;
    updateTimelineEntry(item.id, editingEntryId, {
      date: editDate,
      type: editType,
      content: editContent.trim(),
    });
    cancelEditTimeline();
  };

  const handleInkSave = (e: React.FormEvent) => {
    e.preventDefault();
    changePenInk(item.id, inkName.trim(), inkColor);
    setShowInkEditor(false);
  };

  const handleArchiveConfirm = () => {
    archiveItem(item.id, todayISO(), archiveNote.trim() || undefined);
    setShowArchivePrompt(false);
    setArchiveNote('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={handleCloseWithAutoSave}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] flex flex-col bg-surface-light dark:bg-surface-dark rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 py-4 bg-white dark:bg-card-dark border-b border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {item.category}
            </span>
            <span className="text-xs text-slate-400">
              {item.ownershipType === 'physical'
                ? '실물 애장품'
                : item.ownershipType === 'subscription'
                  ? '정기 구독'
                  : '무형·디지털'}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(item)}
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="수정"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="닫기"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-4 space-y-4 safe-bottom">
          {/* Summary Card */}
          <div className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center gap-3.5">
              <BadgeDisplay
                thumbnailBase64={item.thumbnailBase64}
                badge={item.badge}
                name={item.name}
                size="lg"
              />
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                  {item.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  {isSub ? '구독 시작' : '구입일'} {formatDate(item.startDate)}
                  {isArchived && item.archivedDate
                    ? ` ~ ${formatDate(item.archivedDate)}`
                    : ''}
                </p>
              </div>
            </div>

            {/* Key Metrics */}
            {isArchived ? (
              <div className="mt-4 p-3 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-center">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {isSub ? '해지 완료 최종 기록' : '졸업 최종 기록'}
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                  {isSub
                    ? `총 ${days.toLocaleString('ko-KR')}일 구독 · 누적 지출 ${formatKRW(getSubscriptionTotalSpend(item))}`
                    : `총 ${days.toLocaleString('ko-KR')}일 함께함 · 하루 ${formatKRW(dailyCost)}`}
                </p>
              </div>
            ) : isSub ? (
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                  <p className="text-[11px] text-slate-400">다음 결제</p>
                  <p
                    className={`text-sm font-bold tabular-nums mt-0.5 ${
                      dDay !== null && dDay <= 3
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-blue-600 dark:text-blue-400'
                    }`}
                  >
                    {dDay === null
                      ? '-'
                      : dDay === 0
                        ? 'D-Day'
                        : dDay > 0
                          ? `D-${dDay}`
                          : `D+${Math.abs(dDay)}`}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                  <p className="text-[11px] text-slate-400">월 환산</p>
                  <p className="text-sm font-bold tabular-nums mt-0.5">
                    {formatKRW(getSubscriptionMonthlyCost(item))}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                  <p className="text-[11px] text-slate-400">연간 지출</p>
                  <p className="text-sm font-bold tabular-nums mt-0.5">
                    {formatKRW(getSubscriptionAnnualCost(item))}
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                  <p className="text-[11px] text-slate-400">사용 일수</p>
                  <p className="text-sm font-bold tabular-nums mt-0.5">
                    D+{days.toLocaleString('ko-KR')}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                  <p className="text-[11px] text-slate-400">1일 비용</p>
                  <p className="text-sm font-bold tabular-nums mt-0.5 text-blue-600 dark:text-blue-400">
                    {formatKRW(dailyCost)}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                  <p className="text-[11px] text-slate-400">구매가</p>
                  <p className="text-sm font-bold tabular-nums mt-0.5">
                    {formatKRW(item.price)}
                  </p>
                </div>
              </div>
            )}

            {item.memo && (
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3">
                {item.memo}
              </p>
            )}
          </div>

          {/* 도서: 독서로그 · 왓챠피디아 앱 연결 */}
          {isBook && (
            <div className="grid grid-cols-2 gap-2.5">
              <a
                href={READING_LOG_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="독서로그 앱 열기"
                className="flex items-center justify-between gap-1.5 min-h-[52px] px-2.5 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm active:scale-[0.99] transition"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </span>
                  <span className="text-sm font-bold leading-tight whitespace-nowrap">
                    독서로그
                  </span>
                </span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-90" />
              </a>
              <a
                href={getWatchaPediaUrl(item.name)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="왓챠피디아에서 이 책 검색"
                className="flex items-center justify-between gap-1.5 min-h-[52px] px-2.5 py-2 rounded-2xl bg-[#FF0558] hover:bg-[#e0044e] text-white shadow-sm active:scale-[0.99] transition"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                    <Clapperboard className="w-4 h-4" />
                  </span>
                  <span className="text-sm font-bold leading-tight whitespace-nowrap">
                    왓챠피디아
                  </span>
                </span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-90" />
              </a>
            </div>
          )}

          {/* Fountain Pen Details + Quick Actions */}
          {penStatus.isPen && item.fountainPen && (
            <div className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  🖋️ 만년필 관리 현황
                </h3>
                {penStatus.isDue && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
                    세척 권장 ({penStatus.daysSince}일 경과)
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-400 block text-[11px]">닙 굵기</span>
                  <span className="font-semibold">{item.fountainPen.nibSize}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-400 block text-[11px]">현재 펜입 잉크</span>
                  <span className="font-semibold inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.fountainPen.inkColorTag }}
                    />
                    {item.fountainPen.currentInkName || '미입력'}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-400 block text-[11px]">펜입일</span>
                  <span className="font-semibold tabular-nums">
                    {formatDate(item.fountainPen.inkedDate)}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-400 block text-[11px]">
                    마지막 세척 (주기 {penStatus.cycleDays}일)
                  </span>
                  <span className="font-semibold tabular-nums">
                    {formatDate(item.fountainPen.lastCleanedDate)}
                  </span>
                </div>
              </div>

              {item.fountainPen.pairingMemo && (
                <p className="text-xs text-slate-600 dark:text-slate-300 bg-amber-500/5 border border-amber-500/20 rounded-xl p-2.5">
                  💡 궁합 메모: {item.fountainPen.pairingMemo}
                </p>
              )}

              {!isArchived && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => markPenCleaned(item.id)}
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold active:scale-95 transition"
                  >
                    <Droplets className="w-3.5 h-3.5" />
                    세척 완료
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInkName(item.fountainPen?.currentInkName ?? '');
                      setInkColor(item.fountainPen?.inkColorTag ?? '#1E3A5F');
                      setShowInkEditor((v) => !v);
                    }}
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold active:scale-95 transition"
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    잉크 교체
                  </button>
                </div>
              )}

              {showInkEditor && (
                <form
                  onSubmit={handleInkSave}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 space-y-2.5"
                >
                  <input
                    type="text"
                    value={inkName}
                    onChange={(e) => setInkName(e.target.value)}
                    placeholder="새 잉크 이름 입력"
                    className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-card-dark border border-slate-200 dark:border-slate-700"
                  />
                  <div className="flex gap-1.5 flex-wrap">
                    {INK_COLOR_PRESETS.map((p) => (
                      <button
                        key={p.hex}
                        type="button"
                        onClick={() => setInkColor(p.hex)}
                        className={`w-6 h-6 rounded-full border-2 ${
                          inkColor === p.hex
                            ? 'border-slate-900 dark:border-white scale-110'
                            : 'border-transparent'
                        }`}
                        style={{ backgroundColor: p.hex }}
                      />
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
                  >
                    잉크 교체 저장
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Electronics Details */}
          {item.electronics && (
            <div className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 space-y-2 text-xs">
              <h3 className="font-bold text-slate-500 dark:text-slate-400">
                📱 전자기기 상태
              </h3>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-400">배터리 상태</span>
                <span className="font-semibold">
                  {item.electronics.batteryStatus || '-'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-400">보증 만료일</span>
                <span className="font-semibold tabular-nums">
                  {formatDate(item.electronics.warrantyExpiryDate)}
                </span>
              </div>
              {item.electronics.conditionNotes && (
                <p className="pt-1 text-slate-600 dark:text-slate-300">
                  {item.electronics.conditionNotes}
                </p>
              )}
            </div>
          )}

          {/* General Goods Details */}
          {item.generalGoods &&
            (item.generalGoods.consumableCycle ||
              item.generalGoods.careNotes ||
              item.generalGoods.tags.length > 0) && (
              <div className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 space-y-2 text-xs">
                <h3 className="font-bold text-slate-500 dark:text-slate-400">
                  🎧 관리 · 소모품 정보
                </h3>
                {item.generalGoods.consumableCycle && (
                  <p>
                    <span className="text-slate-400 mr-2">교체 주기</span>
                    <span className="font-semibold">
                      {item.generalGoods.consumableCycle}
                    </span>
                  </p>
                )}
                {item.generalGoods.careNotes && (
                  <p className="text-slate-600 dark:text-slate-300">
                    {item.generalGoods.careNotes}
                  </p>
                )}
                {item.generalGoods.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {item.generalGoods.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

          {/* Subscription Details */}
          {item.subscription && (
            <div className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 space-y-2.5 text-xs">
              <h3 className="font-bold text-slate-500 dark:text-slate-400">
                🔄 구독 정보
              </h3>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-400">결제 주기</span>
                <span className="font-semibold">
                  {item.subscription.billingCycle === 'monthly'
                    ? '월간'
                    : item.subscription.billingCycle === 'yearly'
                      ? '연간'
                      : `${item.subscription.customCycleDays}일마다`}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-400">다음 결제일</span>
                <span className="font-semibold tabular-nums">
                  {formatDate(item.subscription.nextBillingDate)}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-400">결제 수단</span>
                <span className="font-semibold">
                  {item.subscription.paymentMethod || '-'}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">자동 갱신</span>
                <span className="font-semibold">
                  {item.subscription.autoRenew ? '사용 중' : '수동'}
                </span>
              </div>

              <div className="flex gap-2 pt-1">
                {!isArchived && (
                  <button
                    type="button"
                    onClick={() => confirmSubscriptionPayment(item.id)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold active:scale-95 transition"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    결제 확인 (다음 주기로)
                  </button>
                )}
                {item.subscription.manageUrl && (
                  <a
                    href={item.subscription.manageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold inline-flex items-center gap-1"
                  >
                    관리
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Digital Details */}
          {item.digital && (
            <div className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 space-y-2 text-xs">
              <h3 className="font-bold text-slate-500 dark:text-slate-400">
                ☁️ 디지털 · 라이선스 정보
              </h3>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-400">가입 계정</span>
                <span className="font-semibold">
                  {item.digital.accountEmail || '-'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-400">구매 플랫폼</span>
                <span className="font-semibold">
                  {item.digital.platform || '-'}
                </span>
              </div>
              {item.digital.licenseMemo && (
                <p className="pt-1 text-slate-600 dark:text-slate-300">
                  {item.digital.licenseMemo}
                </p>
              )}
            </div>
          )}

          {/* Lifecycle Timeline */}
          <div className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 space-y-3">
            <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400">
              생애주기 타임라인 ({item.timeline.length})
            </h3>

            <form onSubmit={handleAddLog} className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="date"
                  value={newLogDate}
                  onChange={(e) => setNewLogDate(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
                <select
                  value={newLogType}
                  onChange={(e) =>
                    setNewLogType(e.target.value as TimelineEntry['type'])
                  }
                  className="px-2.5 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                >
                  <option value="note">메모</option>
                  <option value="cleaning">세척</option>
                  <option value="ink">잉크</option>
                  <option value="check">점검</option>
                  <option value="price">요금</option>
                </select>
              </div>
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  value={newLogText}
                  onChange={(e) => setNewLogText(e.target.value)}
                  placeholder="한 줄 이력 기록 (예: 배터리 점검, 요금 변경)"
                  className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                />
                <button
                  type="submit"
                  className="shrink-0 whitespace-nowrap px-3 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  기록
                </button>
              </div>
            </form>

            {item.timeline.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-3">
                아직 기록된 이력이 없습니다.
              </p>
            ) : (
              <ul className="space-y-2 pt-1">
                {item.timeline.map((tl) => (
                  <li
                    key={tl.id}
                    className="text-xs py-2 border-t border-slate-100 dark:border-slate-800/80"
                  >
                    {editingEntryId === tl.id ? (
                      <form
                        onSubmit={handleEditSubmit}
                        className="space-y-2"
                      >
                        <div className="flex gap-2">
                          <input
                            type="date"
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                            aria-label="이력 날짜"
                            className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 tabular-nums"
                          />
                          <select
                            value={editType}
                            onChange={(e) =>
                              setEditType(
                                e.target.value as TimelineEntry['type']
                              )
                            }
                            aria-label="이력 유형"
                            className="shrink-0 px-2.5 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                          >
                            {TL_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {TL_LABELS[t]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <textarea
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          onKeyDown={(e) => {
                            if (
                              e.key === 'Enter' &&
                              !e.shiftKey &&
                              !e.nativeEvent.isComposing
                            ) {
                              e.preventDefault();
                              handleEditSubmit();
                            }
                          }}
                          rows={2}
                          aria-label="이력 내용"
                          placeholder="이력 내용"
                          className="w-full min-w-0 px-3 py-2 text-xs leading-relaxed rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 resize-y"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={cancelEditTimeline}
                            className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold"
                          >
                            취소
                          </button>
                          <button
                            type="submit"
                            disabled={!canSaveEdit}
                            className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            저장
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                              {formatDate(tl.date)}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                              {TL_LABELS[tl.type] || '메모'}
                            </span>
                          </div>
                          <p className="text-slate-700 dark:text-slate-200 mt-0.5 whitespace-pre-wrap break-words">
                            {tl.content}
                          </p>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0 -mr-1 -mt-1">
                          <button
                            type="button"
                            onClick={() => startEditTimeline(tl)}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                            aria-label="이력 수정"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingDelete({
                                kind: 'timeline',
                                entryId: tl.id,
                                content: tl.content,
                              })
                            }
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                            aria-label="이력 삭제"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Archive / Reactivate / Delete */}
          <div className="space-y-2 pt-1">
            {showArchivePrompt ? (
              <div className="p-3.5 rounded-2xl bg-white dark:bg-card-dark border border-slate-200 dark:border-slate-700 space-y-2.5">
                <p className="text-xs font-semibold">
                  {isSub
                    ? '구독 해지 완료로 전환할까요? (누적 지출 기록 보존)'
                    : '졸업 처리할까요? (D+Day가 멈추고 최종 기록으로 보존됩니다)'}
                </p>
                <input
                  type="text"
                  value={archiveNote}
                  onChange={(e) => setArchiveNote(e.target.value)}
                  placeholder="한 줄 소감 또는 사유 (선택)"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleArchiveConfirm}
                    className="flex-1 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
                  >
                    확정
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowArchivePrompt(false)}
                    className="flex-1 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
                  >
                    취소
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex gap-2">
                {isArchived ? (
                  <button
                    type="button"
                    onClick={() => reactivateItem(item.id)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-slate-200/80 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {isSub ? '구독 중으로 복구' : '사용 중으로 복구'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowArchivePrompt(true)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-slate-200/80 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold"
                  >
                    <Archive className="w-4 h-4" />
                    {isSub ? '해지 완료로 전환' : '졸업 처리 (아카이브)'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setPendingDelete({ kind: 'item' })}
                  className="px-4 py-3 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-1"
                >
                  <Trash2 className="w-4 h-4" />
                  삭제
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="삭제하시겠습니까?"
        message={
          pendingDelete?.kind === 'timeline'
            ? `'${pendingDelete.content}' 이력을 삭제합니다.\n삭제된 기록은 복구할 수 없습니다.`
            : `'${item.name}' 항목과 모든 타임라인 기록을 삭제합니다.\n삭제된 데이터는 복구할 수 없습니다.`
        }
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (!pendingDelete) return;
          if (pendingDelete.kind === 'timeline') {
            deleteTimelineEntry(item.id, pendingDelete.entryId);
            setPendingDelete(null);
          } else {
            setPendingDelete(null);
            deleteItem(item.id);
            onClose();
          }
        }}
      />
    </div>
  );
};
