import React, { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { CarConsumable } from '../../types';
import { useApp } from '../../context/AppContext';
import { todayISO, uid } from '../../utils/format';
import { ConfirmDialog } from '../ConfirmDialog';

interface ConsumableFormModalProps {
  open: boolean;
  initial?: CarConsumable | null;
  onClose: () => void;
}

export const ConsumableFormModal: React.FC<ConsumableFormModalProps> = ({
  open,
  initial,
  onClose,
}) => {
  const { data, upsertConsumable, deleteConsumable, showToast } = useApp();

  const [name, setName] = useState(initial?.name ?? '');
  const [intervalKm, setIntervalKm] = useState(
    initial?.intervalKm ? String(initial.intervalKm) : ''
  );
  const [intervalMonths, setIntervalMonths] = useState(
    initial?.intervalMonths ? String(initial.intervalMonths) : ''
  );
  const [lastReplacedDate, setLastReplacedDate] = useState(
    initial?.lastReplacedDate ?? data.car.purchaseDate ?? todayISO()
  );
  const [lastReplacedOdometer, setLastReplacedOdometer] = useState(
    String(initial?.lastReplacedOdometer ?? data.car.odometer)
  );
  const [memo, setMemo] = useState(initial?.memo ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!open) return null;

  const saveConsumable = (km?: number, months?: number) => {
    upsertConsumable({
      id: initial?.id ?? uid('cons'),
      name: name.trim(),
      intervalKm: km,
      intervalMonths: months,
      lastReplacedDate,
      lastReplacedOdometer: Math.max(0, Number(lastReplacedOdometer) || 0),
      memo: memo.trim() || undefined,
    });
    showToast(initial ? '소모품이 수정되었습니다.' : '소모품이 추가되었습니다.');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('소모품 이름을 입력해 주세요.');
      return;
    }
    const km = Number(intervalKm) > 0 ? Number(intervalKm) : undefined;
    const months = Number(intervalMonths) > 0 ? Number(intervalMonths) : undefined;
    if (!km && !months) {
      showToast('교체 주기(거리 또는 기간) 중 하나 이상을 입력해 주세요.');
      return;
    }
    saveConsumable(km, months);
    onClose();
  };

  const handleBackdropClose = () => {
    const km = Number(intervalKm) > 0 ? Number(intervalKm) : undefined;
    const months = Number(intervalMonths) > 0 ? Number(intervalMonths) : undefined;
    if (initial && name.trim() && (km || months)) {
      saveConsumable(km, months);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={handleBackdropClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] flex flex-col bg-surface-light dark:bg-surface-dark rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 bg-white dark:bg-card-dark border-b border-slate-200/80 dark:border-slate-800">
          <h2 className="text-base font-bold">
            {initial ? '소모품 항목 수정' : '소모품 항목 추가'}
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
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                소모품명 *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="예: 엔진오일·필터, 점화플러그"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  교체 주기 · 거리 (km)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={intervalKm}
                  onChange={(e) => setIntervalKm(e.target.value)}
                  placeholder="예: 10000"
                  className="w-full px-3 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  교체 주기 · 기간 (개월)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={intervalMonths}
                  onChange={(e) => setIntervalMonths(e.target.value)}
                  placeholder="예: 12"
                  className="w-full px-3 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-500">
                    최근 교체일
                  </label>
                  {data.car.purchaseDate && (
                    <button
                      type="button"
                      onClick={() => setLastReplacedDate(data.car.purchaseDate!)}
                      className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      차량 구입일 적용
                    </button>
                  )}
                </div>
                <input
                  type="date"
                  value={lastReplacedDate}
                  onChange={(e) => setLastReplacedDate(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  교체 시 주행거리 (km)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={lastReplacedOdometer}
                  onChange={(e) => setLastReplacedOdometer(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                메모 (규격/브랜드 등)
              </label>
              <input
                type="text"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="예: 0W-20 합성유, 225/45R17"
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
              저장
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="삭제하시겠습니까?"
        message={`'${initial?.name ?? ''}' 소모품 항목을 삭제합니다.\n삭제된 데이터는 복구할 수 없습니다.`}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          if (initial) {
            deleteConsumable(initial.id);
            onClose();
          }
        }}
      />
    </div>
  );
};
