import React, { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { MaintenanceLog } from '../../types';
import { useApp } from '../../context/AppContext';
import { todayISO, uid } from '../../utils/format';
import { ConfirmDialog } from '../ConfirmDialog';

interface MaintenanceFormModalProps {
  open: boolean;
  initial?: MaintenanceLog | null;
  onClose: () => void;
}

export const MaintenanceFormModal: React.FC<MaintenanceFormModalProps> = ({
  open,
  initial,
  onClose,
}) => {
  const { data, upsertMaintenanceLog, deleteMaintenanceLog, showToast } = useApp();

  const consumableNames = data.consumables.map((c) => c.name);
  const initialSelected = (initial?.items ?? []).filter((it) =>
    consumableNames.includes(it)
  );
  const initialCustom = (initial?.items ?? [])
    .filter((it) => !consumableNames.includes(it))
    .join(', ');

  const [date, setDate] = useState(initial?.date ?? todayISO());
  const [shopName, setShopName] = useState(initial?.shopName ?? '');
  const [selectedConsumables, setSelectedConsumables] =
    useState<string[]>(initialSelected);
  const [customItemsText, setCustomItemsText] = useState(initialCustom);
  const [totalCost, setTotalCost] = useState(
    initial ? String(initial.totalCost) : ''
  );
  const [odometer, setOdometer] = useState(
    String(initial?.odometer ?? data.car.odometer)
  );
  const [memo, setMemo] = useState(initial?.memo ?? '');
  const [syncConsumables, setSyncConsumables] = useState(!initial);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!open) return null;

  const toggleConsumable = (name: string) => {
    setSelectedConsumables((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
    );
  };

  const saveLog = (items: string[]) => {
    upsertMaintenanceLog(
      {
        id: initial?.id ?? uid('maint'),
        date,
        shopName: shopName.trim() || '정비소',
        items,
        totalCost: Math.max(0, Number(totalCost) || 0),
        odometer: Math.max(0, Number(odometer) || 0),
        memo: memo.trim(),
        createdAt: initial?.createdAt ?? Date.now(),
      },
      syncConsumables ? selectedConsumables : undefined
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const customList = customItemsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const items = [...selectedConsumables, ...customList];
    if (items.length === 0) {
      showToast('점검·교체 항목을 1개 이상 선택하거나 입력해 주세요.');
      return;
    }
    saveLog(items);
    onClose();
  };

  const handleBackdropClose = () => {
    const customList = customItemsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const items = [...selectedConsumables, ...customList];
    if (initial && items.length > 0) {
      saveLog(items);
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
        <div className="flex items-center justify-between px-5 py-4 bg-white dark:bg-card-dark border-b border-slate-200/80 dark:border-slate-800">
          <h2 className="text-base font-bold">
            {initial ? '정비 이력 수정' : '정비소 방문 이력 등록'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-4 space-y-3.5 safe-bottom">
          <div className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  방문일
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  누적 주행거리 (km)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={odometer}
                  onChange={(e) => setOdometer(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  정비소명
                </label>
                <input
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="예: 블루핸즈, 자가 정비"
                  className="w-full px-3 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  총 비용 (₩)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={totalCost}
                  onChange={(e) => setTotalCost(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                소모품 항목 선택 (다중 선택)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {consumableNames.map((name) => {
                  const selected = selectedConsumables.includes(name);
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => toggleConsumable(name)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
                        selected
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {name}
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedConsumables.length > 0 && (
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncConsumables}
                  onChange={(e) => setSyncConsumables(e.target.checked)}
                  className="w-4 h-4 accent-blue-600 rounded"
                />
                선택한 소모품의 최근 교체일·주행거리도 함께 갱신
              </label>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                직접 입력 항목 (쉼표로 구분)
              </label>
              <input
                type="text"
                value={customItemsText}
                onChange={(e) => setCustomItemsText(e.target.value)}
                placeholder="예: 하부 점검, 휠 얼라인먼트"
                className="w-full px-3.5 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                정비사 코멘트 / 메모
              </label>
              <textarea
                rows={2}
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="예: 브레이크 패드 잔량 60%, 다음 방문 시 재점검 권장"
                className="w-full px-3.5 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>

          <div className="flex gap-2">
            {initial && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="px-4 py-3.5 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1"
              >
                <Trash2 className="w-4 h-4" />
                삭제
              </button>
            )}
            <button
              type="submit"
              className="flex-1 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold active:scale-[0.99] transition"
            >
              정비 이력 저장
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="삭제하시겠습니까?"
        message={`'${initial?.shopName ?? '정비소'}' 정비 이력을 삭제합니다.\n삭제된 데이터는 복구할 수 없습니다.`}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          if (initial) {
            deleteMaintenanceLog(initial.id);
            onClose();
          }
        }}
      />
    </div>
  );
};
