import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, Plus, Sparkles } from 'lucide-react';
import { MyLogItem, OwnershipType } from '../../types';
import { useApp } from '../../context/AppContext';
import {
  getItemDailyCost,
  getItemUsageDays,
  getSubscriptionDDay,
} from '../../utils/format';
import { ItemCard } from './ItemCard';
import { ItemDetailModal } from './ItemDetailModal';
import { ItemFormModal } from './ItemFormModal';

type SortOption =
  | 'oldest'
  | 'newest'
  | 'price_desc'
  | 'daily_asc'
  | 'renewal_asc';

interface InventoryTabProps {
  externalOpenItemId?: string | null;
  onClearExternalItem?: () => void;
}

export const InventoryTab: React.FC<InventoryTabProps> = ({
  externalOpenItemId,
  onClearExternalItem,
}) => {
  const { data, loadSampleData } = useApp();

  const [typeFilter, setTypeFilter] = useState<'all' | OwnershipType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('전체');
  const [showArchived, setShowArchived] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('oldest');

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MyLogItem | null>(null);

  useEffect(() => {
    if (externalOpenItemId) {
      setSelectedItemId(externalOpenItemId);
      onClearExternalItem?.();
    }
  }, [externalOpenItemId, onClearExternalItem]);

  const selectedItem = useMemo(
    () => data.items.find((i) => i.id === selectedItemId) ?? null,
    [data.items, selectedItemId]
  );

  const filteredItems = useMemo(() => {
    const list = data.items.filter((item) => {
      const archivedMatch = showArchived
        ? item.status === 'archived'
        : item.status !== 'archived';
      if (!archivedMatch) return false;
      if (typeFilter !== 'all' && item.ownershipType !== typeFilter) return false;
      if (categoryFilter !== '전체' && item.category !== categoryFilter)
        return false;
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return getItemUsageDays(b) - getItemUsageDays(a);
        case 'newest':
          return b.createdAt - a.createdAt;
        case 'price_desc':
          return b.price - a.price;
        case 'daily_asc':
          return getItemDailyCost(a) - getItemDailyCost(b);
        case 'renewal_asc': {
          const da = getSubscriptionDDay(a) ?? 99999;
          const db = getSubscriptionDDay(b) ?? 99999;
          return da - db;
        }
        default:
          return 0;
      }
    });
  }, [data.items, typeFilter, categoryFilter, showArchived, sortBy]);

  const activeCount = useMemo(
    () => data.items.filter((i) => i.status !== 'archived').length,
    [data.items]
  );
  const archivedCount = data.items.length - activeCount;

  return (
    <div className="space-y-3.5 md:space-y-4">
      {/* Desktop Header Row */}
      <div className="hidden md:flex items-center justify-between pb-1">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            보관함
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            실물 애장품 · 정기 구독 · 무형 디지털 자산 관리
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingItem(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition active:scale-95"
        >
          <Plus className="w-4 h-4" />
          새 항목 등록
        </button>
      </div>

      {/* First-run sample CTA */}
      {data.items.length === 0 && (
        <div className="bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold">마이로그를 바로 체험해 보세요</p>
            <p className="text-xs text-blue-100 mt-0.5">
              만년필·구독·차계부 샘플 데이터를 불러오고 언제든 초기화할 수 있어요.
            </p>
          </div>
          <button
            type="button"
            onClick={loadSampleData}
            className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white text-blue-700 text-xs font-bold active:scale-95 transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            샘플 채우기
          </button>
        </div>
      )}

      {/* Sticky Top Filter & Category Bar */}
      <div className="sticky top-[calc(56px+max(env(safe-area-inset-top,0px),12px))] md:top-0 z-20 -mx-4 px-4 md:-mx-8 md:px-8 pt-1.5 pb-2.5 bg-surface-light/95 dark:bg-surface-dark/95 backdrop-blur-md border-b border-slate-200/60 dark:border-slate-800/70 space-y-2.5">
        {/* Ownership Type Filter */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: '전체' },
              { id: 'physical', label: '실물 애장품' },
              { id: 'subscription', label: '정기 구독' },
              { id: 'digital', label: '무형·디지털' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition ${
                typeFilter === tab.id
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-white dark:bg-card-dark text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Category Filter Chips */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {['전체', ...data.settings.categories].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium shrink-0 transition ${
                categoryFilter === cat
                  ? 'bg-blue-600/15 text-blue-700 dark:text-blue-300 font-semibold'
                  : 'bg-slate-200/60 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Status Toggle & Sort Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex p-0.5 rounded-xl bg-slate-200/70 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setShowArchived(false)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
              !showArchived
                ? 'bg-white dark:bg-card-dark text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            사용·구독 중 ({activeCount})
          </button>
          <button
            type="button"
            onClick={() => setShowArchived(true)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
              showArchived
                ? 'bg-white dark:bg-card-dark text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            졸업·해지 ({archivedCount})
          </button>
        </div>

        <div className="relative inline-flex items-center">
          <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="pl-7 pr-2.5 py-1.5 rounded-xl bg-white dark:bg-card-dark border border-slate-200/80 dark:border-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 focus:outline-none"
          >
            <option value="oldest">오래 쓴 순</option>
            <option value="newest">최근 등록순</option>
            <option value="price_desc">가격 높은 순</option>
            <option value="daily_asc">1일 비용 낮은 순</option>
            <option value="renewal_asc">갱신 임박순</option>
          </select>
        </div>
      </div>

      {/* Item List */}
      {filteredItems.length === 0 ? (
        <div className="bg-white dark:bg-card-dark rounded-2xl p-8 text-center border border-slate-200/70 dark:border-slate-800">
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            표시할 항목이 없습니다
          </p>
          <p className="text-xs text-slate-400 mt-1">
            우측 하단 + 버튼을 눌러 첫 애장품이나 구독을 등록해 보세요.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 md:gap-3">
          {filteredItems.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              onClick={() => setSelectedItemId(item.id)}
            />
          ))}
        </div>
      )}

      {/* Floating Action Button (Mobile only) */}
      <button
        type="button"
        onClick={() => {
          setEditingItem(null);
          setFormOpen(true);
        }}
        className="md:hidden fixed right-4 bottom-[calc(76px+env(safe-area-inset-bottom,0px))] z-20 w-[54px] h-[54px] rounded-2xl bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/30 flex items-center justify-center active:scale-95 transition"
        aria-label="새 항목 등록"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Detail Modal */}
      <ItemDetailModal
        item={selectedItem}
        onClose={() => setSelectedItemId(null)}
        onEdit={(item) => {
          setSelectedItemId(null);
          setEditingItem(item);
          setFormOpen(true);
        }}
      />

      {/* Add / Edit Modal */}
      {formOpen && (
        <ItemFormModal
          open={formOpen}
          initialItem={editingItem}
          onClose={() => {
            setFormOpen(false);
            setEditingItem(null);
          }}
        />
      )}
    </div>
  );
};
