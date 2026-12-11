import { Heart, Trash2, X } from 'lucide-react';
import { useEffect } from 'react';
import type { Listing } from '../types/housing';
import { formatLayout, formatPing, formatPrice, getBuilderTierMeta } from '../utils/formatters';

interface FavoritesDrawerProps {
  readonly open: boolean;
  readonly items: readonly Listing[];
  readonly onClose: () => void;
  readonly onSelectListing: (listing: Listing) => void;
  readonly onRemoveFavorite: (listing: Listing) => void;
}

export function FavoritesDrawer({
  open,
  items,
  onClose,
  onSelectListing,
  onRemoveFavorite,
}: FavoritesDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1100] flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 fill-rose-500 text-rose-500" />
            <h2 className="text-base font-bold text-slate-900">
              收藏物件清單（{items.length}）
            </h2>
          </div>
          <button
            type="button"
            aria-label="關閉收藏清單"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {items.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-500">
              目前沒有收藏任何房屋，點擊卡片右上角愛心即可收藏（自動保存於本機瀏覽器）。
            </div>
          ) : (
            items.map((item) => {
              const tierMeta = item.builderMatch
                ? getBuilderTierMeta(item.builderMatch.tier)
                : null;
              return (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-indigo-300"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectListing(item);
                      onClose();
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    {item.builderMatch && tierMeta && (
                      <span
                        className={`mb-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${tierMeta.badgeClass}`}
                      >
                        {tierMeta.shortLabel} {item.builderMatch.groupName}
                      </span>
                    )}
                    <div className="truncate text-sm font-bold text-slate-900">{item.title}</div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {item.city}
                      {item.district} · {formatLayout(item)} · {formatPing(item.totalPing)}
                    </div>
                    <div className="mt-1 text-sm font-extrabold text-rose-600">
                      {formatPrice(item.totalPrice)}
                    </div>
                  </button>

                  <button
                    type="button"
                    aria-label={`取消收藏 ${item.title}`}
                    onClick={() => onRemoveFavorite(item)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
