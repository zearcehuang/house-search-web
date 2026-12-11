import { Award, Trash2, X } from 'lucide-react';
import { useEffect } from 'react';
import type { Listing } from '../types/housing';
import {
  formatBuildingType,
  formatFloor,
  formatHouseAge,
  formatLayout,
  formatPing,
  formatPrice,
  formatUnitPrice,
  getBuilderTierMeta,
} from '../utils/formatters';

interface CompareModalProps {
  readonly open: boolean;
  readonly items: readonly Listing[];
  readonly onClose: () => void;
  readonly onRemoveItem: (listing: Listing) => void;
  readonly onClearAll: () => void;
  readonly onSelectListing: (listing: Listing) => void;
}

export function CompareModal({
  open,
  items,
  onClose,
  onRemoveItem,
  onClearAll,
  onSelectListing,
}: CompareModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const minPrice = items.length > 0 ? Math.min(...items.map((i) => i.totalPrice)) : null;
  const validUnitPrices = items.map((i) => i.unitPrice).filter((v): v is number => v !== null && v > 0);
  const minUnitPrice = validUnitPrices.length > 0 ? Math.min(...validUnitPrices) : null;
  const maxPing = items.length > 0 ? Math.max(...items.map((i) => i.totalPing)) : null;
  const validAges = items.map((i) => i.houseAge).filter((v): v is number => v !== null);
  const minAge = validAges.length > 0 ? Math.min(...validAges) : null;

  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              待售房屋並排比較表（最多 4 間）
            </h2>
            <p className="text-xs text-slate-500">
              綠字自動標示各指標最優項目（最低總價、最低單價、最大坪數、最新屋齡）
            </p>
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:border-rose-300 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
                全部清除
              </button>
            )}
            <button
              type="button"
              aria-label="關閉比較表"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-5">
          {items.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500">
              尚未加入比較物件，請在待售卡片或詳情頁點擊「加入比較」按鈕。
            </div>
          ) : (
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="w-28 py-3 pr-3 font-semibold text-slate-500">比較項目</th>
                  {items.map((item) => (
                    <th key={item.id} className="w-56 px-3 py-3 align-top">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectListing(item);
                            onClose();
                          }}
                          className="line-clamp-2 text-left text-sm font-bold text-indigo-700 hover:underline"
                        >
                          {item.title}
                        </button>
                        <button
                          type="button"
                          aria-label={`移出 ${item.title}`}
                          onClick={() => onRemoveItem(item)}
                          className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="mt-1 font-normal text-slate-500">
                        {item.city}
                        {item.district} · {item.communityName || item.road}
                      </p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-3 pr-3 font-semibold text-slate-600">品牌建商等級</td>
                  {items.map((item) => {
                    const meta = item.builderMatch
                      ? getBuilderTierMeta(item.builderMatch.tier)
                      : null;
                    return (
                      <td key={item.id} className="px-3 py-3">
                        {item.builderMatch && meta ? (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                          >
                            <Award className="h-3 w-3" />
                            {meta.shortLabel} {item.builderMatch.groupName}
                            {item.builderMatch.isSubsidiary
                              ? `（${item.builderMatch.matchedEntity}）`
                              : ''}
                          </span>
                        ) : (
                          <span className="text-slate-400">一般／未標示</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="py-3 pr-3 font-semibold text-slate-600">開價總價</td>
                  {items.map((item) => (
                    <td
                      key={item.id}
                      className={`px-3 py-3 text-sm font-bold ${
                        item.totalPrice === minPrice ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {formatPrice(item.totalPrice)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-3 font-semibold text-slate-600">每坪單價</td>
                  {items.map((item) => (
                    <td
                      key={item.id}
                      className={`px-3 py-3 font-semibold ${
                        item.unitPrice !== null && item.unitPrice === minUnitPrice
                          ? 'text-emerald-600'
                          : 'text-slate-800'
                      }`}
                    >
                      {formatUnitPrice(item.unitPrice)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-3 font-semibold text-slate-600">建坪</td>
                  {items.map((item) => (
                    <td
                      key={item.id}
                      className={`px-3 py-3 font-semibold ${
                        item.totalPing === maxPing ? 'text-emerald-600' : 'text-slate-800'
                      }`}
                    >
                      {formatPing(item.totalPing)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-3 font-semibold text-slate-600">格局／樓層</td>
                  {items.map((item) => (
                    <td key={item.id} className="px-3 py-3 text-slate-700">
                      {formatLayout(item)} · {formatFloor(item.floor, item.totalFloor)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-3 font-semibold text-slate-600">屋齡</td>
                  {items.map((item) => (
                    <td
                      key={item.id}
                      className={`px-3 py-3 font-semibold ${
                        item.houseAge !== null && item.houseAge === minAge
                          ? 'text-emerald-600'
                          : 'text-slate-700'
                      }`}
                    >
                      {formatHouseAge(item.houseAge)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-3 font-semibold text-slate-600">建物類型／車位</td>
                  {items.map((item) => (
                    <td key={item.id} className="px-3 py-3 text-slate-700">
                      {formatBuildingType(item.buildingCategory)} ·{' '}
                      {item.hasParking ? '含車位' : '無車位'}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
