import React, { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  Fuel,
  Gauge,
  Plus,
  RefreshCw,
  Wrench,
} from 'lucide-react';
import { CarConsumable, FuelLog, MaintenanceLog } from '../../types';
import { useApp } from '../../context/AppContext';
import {
  daysBetween,
  formatDate,
  formatKRW,
  formatNumber,
  getConsumableStatus,
  todayISO,
} from '../../utils/format';
import { ConfirmDialog } from '../ConfirmDialog';
import { ConsumableFormModal } from './ConsumableFormModal';
import { FuelFormModal } from './FuelFormModal';
import { MaintenanceFormModal } from './MaintenanceFormModal';

type CarSubTab = 'consumables' | 'fuel' | 'maintenance';

export const CarTab: React.FC = () => {
  const { data, updateCarProfile, replaceConsumableNow } = useApp();

  const [subTab, setSubTab] = useState<CarSubTab>('consumables');
  const [editingCar, setEditingCar] = useState(false);
  const [carNameInput, setCarNameInput] = useState(data.car.name);
  const [purchaseDateInput, setPurchaseDateInput] = useState(
    data.car.purchaseDate || todayISO()
  );
  const [odometerInput, setOdometerInput] = useState(String(data.car.odometer));
  const [odometerDateInput, setOdometerDateInput] = useState(
    data.car.odometerUpdatedDate || todayISO()
  );
  const [syncUnreplaced, setSyncUnreplaced] = useState(true);

  const [consModalOpen, setConsModalOpen] = useState(false);
  const [editingCons, setEditingCons] = useState<CarConsumable | null>(null);

  const [fuelModalOpen, setFuelModalOpen] = useState(false);
  const [editingFuel, setEditingFuel] = useState<FuelLog | null>(null);

  const [maintModalOpen, setMaintModalOpen] = useState(false);
  const [editingMaint, setEditingMaint] = useState<MaintenanceLog | null>(null);
  const [pendingReplaceCons, setPendingReplaceCons] =
    useState<CarConsumable | null>(null);

  const sortedConsumables = useMemo(() => {
    return [...data.consumables]
      .map((c) => ({ c, status: getConsumableStatus(c, data.car.odometer) }))
      .sort((a, b) => b.status.ratio - a.status.ratio);
  }, [data.consumables, data.car.odometer]);

  const sortedFuelLogs = useMemo(() => {
    return [...data.fuelLogs].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.odometer - a.odometer;
    });
  }, [data.fuelLogs]);

  const sortedMaintLogs = useMemo(() => {
    return [...data.maintenanceLogs].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.createdAt - a.createdAt;
    });
  }, [data.maintenanceLogs]);

  const fuelByMonth = useMemo(() => {
    const groups: { ym: string; label: string; total: number; logs: FuelLog[] }[] = [];
    const map = new Map<string, FuelLog[]>();
    for (const log of sortedFuelLogs) {
      const ym = (log.date || '').slice(0, 7) || '미지정';
      const arr = map.get(ym) || [];
      arr.push(log);
      map.set(ym, arr);
    }
    for (const [ym, logs] of map.entries()) {
      const [y, m] = ym.split('-');
      const label = y && m ? `${y}년 ${Number(m)}월` : ym;
      const total = logs.reduce((acc, l) => acc + l.totalCost, 0);
      groups.push({ ym, label, total, logs });
    }
    return groups;
  }, [sortedFuelLogs]);

  const maintByMonth = useMemo(() => {
    const groups: {
      ym: string;
      label: string;
      total: number;
      logs: MaintenanceLog[];
    }[] = [];
    const map = new Map<string, MaintenanceLog[]>();
    for (const log of sortedMaintLogs) {
      const ym = (log.date || '').slice(0, 7) || '미지정';
      const arr = map.get(ym) || [];
      arr.push(log);
      map.set(ym, arr);
    }
    for (const [ym, logs] of map.entries()) {
      const [y, m] = ym.split('-');
      const label = y && m ? `${y}년 ${Number(m)}월` : ym;
      const total = logs.reduce((acc, l) => acc + l.totalCost, 0);
      groups.push({ ym, label, total, logs });
    }
    return groups;
  }, [sortedMaintLogs]);

  const handleCarSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateCarProfile(
      {
        name: carNameInput.trim() || '내 자동차',
        purchaseDate: purchaseDateInput || undefined,
        odometer: Math.max(0, Number(odometerInput) || 0),
        odometerUpdatedDate: odometerDateInput || todayISO(),
      },
      syncUnreplaced
    );
    setEditingCar(false);
  };

  const openFab = () => {
    if (subTab === 'consumables') {
      setEditingCons(null);
      setConsModalOpen(true);
    } else if (subTab === 'fuel') {
      setEditingFuel(null);
      setFuelModalOpen(true);
    } else {
      setEditingMaint(null);
      setMaintModalOpen(true);
    }
  };

  return (
    <div className="space-y-4">
      {/* Desktop Header Row */}
      <div className="hidden md:flex items-center justify-between pb-1">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            차계부
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            소모품 교체 주기 · 주유 연비 · 정비소 방문 이력
          </p>
        </div>
        <button
          type="button"
          onClick={openFab}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition active:scale-95"
        >
          <Plus className="w-4 h-4" />
          {subTab === 'consumables'
            ? '소모품 추가'
            : subTab === 'fuel'
              ? '주유 기록 추가'
              : '정비 이력 등록'}
        </button>
      </div>

      {/* Top My Car Status Card */}
      <div className="bg-white dark:bg-card-dark rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        {editingCar ? (
          <form onSubmit={handleCarSave} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  차량명
                </label>
                <input
                  type="text"
                  value={carNameInput}
                  onChange={(e) => setCarNameInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  차량 구입일 (등록일)
                </label>
                <input
                  type="date"
                  value={purchaseDateInput}
                  onChange={(e) => setPurchaseDateInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  현재 누적 주행거리 (km)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={odometerInput}
                  onChange={(e) => setOdometerInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  주행거리 기준일
                </label>
                <input
                  type="date"
                  value={odometerDateInput}
                  onChange={(e) => setOdometerDateInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={syncUnreplaced}
                onChange={(e) => setSyncUnreplaced(e.target.checked)}
                className="w-4 h-4 accent-blue-600 rounded"
              />
              교체 이력 없는 기본 소모품의 기준일도 차량 구입일로 맞추기
            </label>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold flex items-center justify-center gap-1"
              >
                <Check className="w-3.5 h-3.5" />
                저장
              </button>
              <button
                type="button"
                onClick={() => setEditingCar(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
              >
                취소
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 min-w-0 whitespace-nowrap overflow-hidden">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                {data.car.name}
              </span>
              {data.car.purchaseDate && (
                <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                  · 구입 {formatDate(data.car.purchaseDate)} (D+
                  {Math.max(1, daysBetween(data.car.purchaseDate, todayISO()) + 1).toLocaleString('ko-KR')})
                </span>
              )}
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-extrabold tracking-tight tabular-nums text-slate-900 dark:text-white">
                    {formatNumber(data.car.odometer)}
                  </span>
                  <span className="text-sm font-semibold text-slate-400">km</span>
                </div>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                  {formatDate(
                    data.car.odometerUpdatedDate ||
                      new Date(data.car.updatedAt || Date.now())
                        .toISOString()
                        .slice(0, 10)
                  )}{' '}
                  기준
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCarNameInput(data.car.name);
                  setPurchaseDateInput(data.car.purchaseDate || todayISO());
                  setOdometerInput(String(data.car.odometer));
                  setOdometerDateInput(data.car.odometerUpdatedDate || todayISO());
                  setSyncUnreplaced(true);
                  setEditingCar(true);
                }}
                className="shrink-0 whitespace-nowrap px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 active:scale-95 transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
                정보 수정
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Sub Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-800/90">
        {(
          [
            { id: 'consumables', label: '소모품', icon: Gauge },
            { id: 'fuel', label: '주유', icon: Fuel },
            { id: 'maintenance', label: '정비 이력', icon: Wrench },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
              subTab === id
                ? 'bg-white dark:bg-card-dark text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* 1. 소모품 관리 */}
      {subTab === 'consumables' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 md:gap-3 pb-20 md:pb-4">
          {sortedConsumables.map(({ c, status }) => {
            const barWidth = Math.min(100, Math.max(2, status.percent));
            const barColor =
              status.severity === 'overdue'
                ? 'bg-rose-500'
                : status.severity === 'soon'
                  ? 'bg-amber-500'
                  : 'bg-emerald-500';
            const badgeColor =
              status.severity === 'overdue'
                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                : status.severity === 'soon'
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400';

            return (
              <div
                key={c.id}
                className="bg-white dark:bg-card-dark rounded-2xl p-3.5 border border-slate-200/70 dark:border-slate-800 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCons(c);
                      setConsModalOpen(true);
                    }}
                    className="text-left min-w-0 flex-1"
                  >
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {c.name}
                      </h3>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums ${badgeColor}`}
                      >
                        {status.percent}%
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                      주기:{' '}
                      {[
                        c.intervalKm ? `${formatNumber(c.intervalKm)}km` : null,
                        c.intervalMonths ? `${c.intervalMonths}개월` : null,
                      ]
                        .filter(Boolean)
                        .join(' / ')}
                      {' · '}최근 {formatDate(c.lastReplacedDate)} (
                      {formatNumber(c.lastReplacedOdometer)}km)
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPendingReplaceCons(c)}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-[11px] font-semibold active:scale-95 transition"
                  >
                    <RefreshCw className="w-3 h-3" />
                    교체 완료
                  </button>
                </div>

                {/* Progress Gauge */}
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>

                {/* Remaining details */}
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>
                    {status.remainingKm !== null
                      ? status.remainingKm >= 0
                        ? `거리 잔여 ${formatNumber(status.remainingKm)}km`
                        : `거리 ${formatNumber(Math.abs(status.remainingKm))}km 초과`
                      : '기간 기준 관리'}
                  </span>
                  <span>
                    {status.remainingDays !== null
                      ? status.remainingDays >= 0
                        ? `기간 잔여 ${status.remainingDays}일`
                        : `기간 ${Math.abs(status.remainingDays)}일 초과`
                      : ''}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. 주유 기록 (월별 구분) */}
      {subTab === 'fuel' && (
        <div className="space-y-4 pb-20 md:pb-4">
          {fuelByMonth.length === 0 ? (
            <div className="bg-white dark:bg-card-dark rounded-2xl p-8 text-center border border-slate-200/70 dark:border-slate-800">
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                주유 기록이 없습니다
              </p>
              <p className="text-xs text-slate-400 mt-1">
                우측 하단 + 버튼을 눌러 주유 내역을 기록해 보세요.
              </p>
            </div>
          ) : (
            fuelByMonth.map((group) => (
              <div key={group.ym} className="space-y-2">
                <div className="flex items-baseline justify-between px-1">
                  <h3 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">
                    {group.label}
                  </h3>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                    월 합계 {formatKRW(group.total)}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 md:gap-3">
                  {group.logs.map((log, logIdx) => {
                    const spanFullOnOddLast =
                      group.logs.length % 2 === 1 &&
                      logIdx === group.logs.length - 1;
                    return (
                      <button
                        key={log.id}
                        type="button"
                        onClick={() => {
                          setEditingFuel(log);
                          setFuelModalOpen(true);
                        }}
                        className={`w-full text-left bg-white dark:bg-card-dark rounded-2xl p-3.5 border border-slate-200/70 dark:border-slate-800 active:scale-[0.99] transition ${
                          spanFullOnOddLast ? 'md:col-span-2' : ''
                        }`}
                      >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs text-slate-400 tabular-nums">
                            {formatDate(log.date)} · {log.stationName}
                          </p>
                          <p className="text-base font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
                            {formatKRW(log.totalCost)}
                          </p>
                        </div>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                          {formatNumber(log.odometer)} km
                        </span>
                      </div>
                      {(log.pricePerLiter > 0 || log.memo) && (
                        <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums gap-2">
                          <span>
                            {log.pricePerLiter > 0 && log.liters > 0
                              ? `${log.liters.toFixed(2)}L (${formatKRW(log.pricePerLiter)}/L)`
                              : ''}
                          </span>
                          {log.memo && (
                            <span className="truncate text-[11px]">
                              {log.memo}
                            </span>
                          )}
                        </div>
                      )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 3. 정비소 방문 이력 (월별 구분) */}
      {subTab === 'maintenance' && (
        <div className="space-y-4 pb-20 md:pb-4">
          {maintByMonth.length === 0 ? (
            <div className="bg-white dark:bg-card-dark rounded-2xl p-8 text-center border border-slate-200/70 dark:border-slate-800">
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                정비 이력이 없습니다
              </p>
              <p className="text-xs text-slate-400 mt-1">
                소모품 교체 완료 버튼을 누르거나 우측 하단 + 버튼으로 등록하세요.
              </p>
            </div>
          ) : (
            maintByMonth.map((group) => (
              <div key={group.ym} className="space-y-2">
                <div className="flex items-baseline justify-between px-1">
                  <h3 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">
                    {group.label}
                  </h3>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                    월 합계 {formatKRW(group.total)}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 md:gap-3">
                  {group.logs.map((log, logIdx) => {
                    const spanFullOnOddLast =
                      group.logs.length % 2 === 1 &&
                      logIdx === group.logs.length - 1;
                    return (
                      <button
                        key={log.id}
                        type="button"
                        onClick={() => {
                          setEditingMaint(log);
                          setMaintModalOpen(true);
                        }}
                        className={`w-full text-left bg-white dark:bg-card-dark rounded-2xl p-3.5 border border-slate-200/70 dark:border-slate-800 active:scale-[0.99] transition space-y-2 ${
                          spanFullOnOddLast ? 'md:col-span-2' : ''
                        }`}
                      >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs text-slate-400 tabular-nums">
                            {formatDate(log.date)} · {log.shopName}
                          </p>
                          <p className="text-base font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
                            {formatKRW(log.totalCost)}
                          </p>
                        </div>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                          {formatNumber(log.odometer)} km
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {log.items.map((it, idx) => (
                          <span
                            key={`${it}-${idx}`}
                            className="px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-700 dark:text-blue-300 text-[11px] font-semibold"
                          >
                            {it}
                          </span>
                        ))}
                      </div>

                      {log.memo && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          {log.memo}
                        </p>
                      )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Floating Action Button (Mobile only) */}
      <button
        type="button"
        onClick={openFab}
        className="md:hidden fixed right-4 bottom-[calc(76px+env(safe-area-inset-bottom,0px))] z-20 w-[54px] h-[54px] rounded-2xl bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/30 flex items-center justify-center active:scale-95 transition"
        aria-label="차계부 항목 추가"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Modals */}
      {consModalOpen && (
        <ConsumableFormModal
          open={consModalOpen}
          initial={editingCons}
          onClose={() => {
            setConsModalOpen(false);
            setEditingCons(null);
          }}
        />
      )}
      {fuelModalOpen && (
        <FuelFormModal
          open={fuelModalOpen}
          initial={editingFuel}
          onClose={() => {
            setFuelModalOpen(false);
            setEditingFuel(null);
          }}
        />
      )}
      {maintModalOpen && (
        <MaintenanceFormModal
          open={maintModalOpen}
          initial={editingMaint}
          onClose={() => {
            setMaintModalOpen(false);
            setEditingMaint(null);
          }}
        />
      )}
      <ConfirmDialog
        open={pendingReplaceCons !== null}
        title="교체 등록하시겠습니까?"
        message={`'${pendingReplaceCons?.name ?? ''}'을(를) 오늘 날짜(${formatDate(todayISO())})와 현재 주행거리(${formatNumber(data.car.odometer)}km)로 교체 등록합니다.`}
        confirmLabel="교체 등록"
        onCancel={() => setPendingReplaceCons(null)}
        onConfirm={() => {
          if (pendingReplaceCons) {
            replaceConsumableNow(pendingReplaceCons.id);
          }
          setPendingReplaceCons(null);
        }}
      />
    </div>
  );
};
