import React, { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { FuelLog } from '../../types';
import { useApp } from '../../context/AppContext';
import { todayISO, uid } from '../../utils/format';
import { ConfirmDialog } from '../ConfirmDialog';

interface FuelFormModalProps {
  open: boolean;
  initial?: FuelLog | null;
  onClose: () => void;
}

export const FuelFormModal: React.FC<FuelFormModalProps> = ({
  open,
  initial,
  onClose,
}) => {
  const { data, upsertFuelLog, deleteFuelLog, showToast } = useApp();

  const [date, setDate] = useState(initial?.date ?? todayISO());
  const [stationName, setStationName] = useState(initial?.stationName ?? '');
  const [totalCost, setTotalCost] = useState(
    initial ? String(initial.totalCost) : ''
  );
  const [pricePerLiter, setPricePerLiter] = useState(
    initial ? String(initial.pricePerLiter) : ''
  );
  const [odometer, setOdometer] = useState(
    String(initial?.odometer ?? data.car.odometer)
  );
  const [memo, setMemo] = useState(initial?.memo ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!open) return null;

  const costNum = Number(totalCost) || 0;
  const pplNum = Number(pricePerLiter) || 0;
  const calculatedLiters =
    costNum > 0 && pplNum > 0 ? Number((costNum / pplNum).toFixed(2)) : 0;

  const saveLog = () => {
    upsertFuelLog({
      id: initial?.id ?? uid('fuel'),
      date,
      stationName: stationName.trim() || '주유소',
      totalCost: costNum,
      pricePerLiter: pplNum,
      liters: calculatedLiters,
      odometer: Math.max(0, Number(odometer) || 0),
      memo: memo.trim(),
      createdAt: initial?.createdAt ?? Date.now(),
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (costNum <= 0) {
      showToast('주유 금액을 입력해 주세요.');
      return;
    }
    saveLog();
    onClose();
  };

  const handleBackdropClose = () => {
    if (initial && costNum > 0) {
      saveLog();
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
            {initial ? '주유 기록 수정' : '주유 기록 추가'}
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
                  주유 날짜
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

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                주유소명 (선택)
              </label>
              <input
                type="text"
                value={stationName}
                onChange={(e) => setStationName(e.target.value)}
                placeholder="예: GS칼텍스 판교셀프"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  주유 금액 (₩) *
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  required
                  value={totalCost}
                  onChange={(e) => setTotalCost(e.target.value)}
                  placeholder="55000"
                  className="w-full px-3 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  리터당 단가 (₩/L, 선택)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={pricePerLiter}
                  onChange={(e) => setPricePerLiter(e.target.value)}
                  placeholder="선택 입력"
                  className="w-full px-3 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </div>
            </div>

            {pplNum > 0 && (
              <div className="p-3 rounded-xl bg-blue-500/10 flex items-center justify-between text-xs">
                <span className="font-medium text-blue-700 dark:text-blue-300">
                  자동 계산 주유량
                </span>
                <span className="font-bold text-blue-700 dark:text-blue-300 tabular-nums text-sm">
                  {calculatedLiters.toFixed(2)} L
                </span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                메모
              </label>
              <input
                type="text"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="가득 주유, 고속 주행 등"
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
              주유 기록 저장
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="삭제하시겠습니까?"
        message={`'${initial?.stationName ?? '주유소'}' 주유 기록을 삭제합니다.\n삭제된 데이터는 복구할 수 없습니다.`}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          if (initial) {
            deleteFuelLog(initial.id);
            onClose();
          }
        }}
      />
    </div>
  );
};
