import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Archive, Fuel, Gauge, Search, Wrench, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDate, formatKRW, formatNumber } from '../utils/format';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectInventoryItem: (itemId: string) => void;
  onSelectCar: () => void;
}

interface SearchHit {
  id: string;
  group: 'inventory' | 'consumable' | 'fuel' | 'maintenance';
  title: string;
  subtitle: string;
  meta: string;
  itemId?: string;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  open,
  onClose,
  onSelectInventoryItem,
  onSelectCar,
}) => {
  const { data } = useApp();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
    }
  }, [open]);

  const results = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const hits: SearchHit[] = [];

    // 1. 보관함 (아이템 + 확장 필드 + 타임라인)
    for (const item of data.items) {
      const searchable = [
        item.name,
        item.category,
        item.memo,
        item.startDate,
        item.archivedDate || '',
        item.fountainPen?.currentInkName || '',
        item.fountainPen?.nibSize || '',
        item.fountainPen?.pairingMemo || '',
        item.electronics?.batteryStatus || '',
        item.electronics?.conditionNotes || '',
        item.generalGoods?.consumableCycle || '',
        item.generalGoods?.careNotes || '',
        ...(item.generalGoods?.tags || []),
        item.subscription?.paymentMethod || '',
        item.digital?.accountEmail || '',
        item.digital?.platform || '',
        item.digital?.licenseMemo || '',
        ...item.timeline.map((t) => `${t.date} ${t.content}`),
      ]
        .join(' ')
        .toLowerCase();

      if (searchable.includes(q)) {
        hits.push({
          id: `inv_${item.id}`,
          group: 'inventory',
          title: item.name,
          subtitle: `${item.category} · ${formatKRW(item.price)}`,
          meta: formatDate(item.startDate),
          itemId: item.id,
        });
      }
    }

    // 2. 차계부 소모품
    for (const c of data.consumables) {
      const searchable = `${c.name} ${c.memo || ''} ${c.lastReplacedDate}`.toLowerCase();
      if (searchable.includes(q)) {
        hits.push({
          id: `cons_${c.id}`,
          group: 'consumable',
          title: c.name,
          subtitle: `${data.car.name} · 최근 ${formatDate(c.lastReplacedDate)}`,
          meta: `${formatNumber(c.lastReplacedOdometer)}km`,
        });
      }
    }

    // 3. 주유 기록
    for (const f of data.fuelLogs) {
      const searchable = `${f.stationName} ${f.date} ${f.memo}`.toLowerCase();
      if (searchable.includes(q)) {
        hits.push({
          id: `fuel_${f.id}`,
          group: 'fuel',
          title: `${f.stationName} 주유`,
          subtitle: `${formatKRW(f.totalCost)} · ${f.liters.toFixed(1)}L`,
          meta: formatDate(f.date),
        });
      }
    }

    // 4. 정비 이력
    for (const m of data.maintenanceLogs) {
      const searchable = `${m.shopName} ${m.items.join(' ')} ${m.date} ${m.memo}`.toLowerCase();
      if (searchable.includes(q)) {
        hits.push({
          id: `maint_${m.id}`,
          group: 'maintenance',
          title: `${m.shopName} · ${m.items.join(', ')}`,
          subtitle: `${formatKRW(m.totalCost)}${m.memo ? ` · ${m.memo}` : ''}`,
          meta: formatDate(m.date),
        });
      }
    }

    return hits;
  }, [data, query]);

  if (!open) return null;

  const renderIcon = (group: SearchHit['group']) => {
    switch (group) {
      case 'inventory':
        return <Archive className="w-4 h-4 text-blue-500" />;
      case 'consumable':
        return <Gauge className="w-4 h-4 text-amber-500" />;
      case 'fuel':
        return <Fuel className="w-4 h-4 text-emerald-500" />;
      case 'maintenance':
        return <Wrench className="w-4 h-4 text-indigo-500" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-sm p-4 pt-[max(env(safe-area-inset-top,16px),20px)] md:pt-20"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-card-dark rounded-3xl overflow-hidden shadow-2xl border border-slate-200/80 dark:border-slate-800 flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-2.5 px-4 py-3.5 border-b border-slate-200/80 dark:border-slate-800">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="애장품, 잉크, 구독, 주유소, 정비 내역 통합 검색..."
            className="flex-1 min-w-0 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs text-slate-400 hover:text-slate-600 px-1.5"
            >
              지우기
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            aria-label="검색 닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="overflow-y-auto p-3 space-y-1.5">
          {!query.trim() ? (
            <div className="py-8 text-center text-xs text-slate-400 space-y-1">
              <p className="font-semibold text-slate-500 dark:text-slate-300">
                모든 데이터를 한 번에 검색하세요
              </p>
              <p>예: 만년필, 츠키요, 유튜브, 엔진오일, 판교셀프</p>
            </div>
          ) : results.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              &lsquo;{query}&rsquo;에 대한 검색 결과가 없습니다.
            </p>
          ) : (
            results.map((hit) => (
              <button
                key={hit.id}
                type="button"
                onClick={() => {
                  onClose();
                  if (hit.group === 'inventory' && hit.itemId) {
                    onSelectInventoryItem(hit.itemId);
                  } else {
                    onSelectCar();
                  }
                }}
                className="w-full text-left flex items-center gap-3 p-3 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800/80 transition"
              >
                <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                  {renderIcon(hit.group)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {hit.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {hit.subtitle}
                  </p>
                </div>
                <span className="text-[11px] font-mono text-slate-400 tabular-nums shrink-0">
                  {hit.meta}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
