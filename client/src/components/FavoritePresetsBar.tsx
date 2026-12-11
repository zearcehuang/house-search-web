import { BookmarkPlus, RotateCcw, Star, X } from 'lucide-react';
import { useState } from 'react';
import { isPresetMatchingFilters } from '../hooks/useFavoritePresets';
import type { FavoritePreset, SearchFilters } from '../types/housing';

interface FavoritePresetsBarProps {
  readonly presets: readonly FavoritePreset[];
  readonly currentFilters: SearchFilters;
  readonly onApplyPreset: (preset: FavoritePreset) => void;
  readonly onSaveCurrentAsPreset: (label: string) => void;
  readonly onRemovePreset: (id: string) => void;
  readonly onResetDefaults: () => void;
}

export function FavoritePresetsBar({
  presets,
  currentFilters,
  onApplyPreset,
  onSaveCurrentAsPreset,
  onRemovePreset,
  onResetDefaults,
}: FavoritePresetsBarProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newLabel, setNewLabel] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    onSaveCurrentAsPreset(newLabel.trim());
    setNewLabel('');
    setIsAdding(false);
  };

  return (
    <div className="border-b border-slate-200 bg-indigo-50/40">
      <div className="mx-auto flex max-w-[1600px] items-center gap-1.5 overflow-x-auto px-3.5 py-1.5">
        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-indigo-900">
          <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
          最愛：
        </span>

        {presets.map((preset) => {
          const active = isPresetMatchingFilters(preset, currentFilters);
          return (
            <div
              key={preset.id}
              className={`inline-flex shrink-0 items-center rounded-full border text-[11px] transition ${
                active
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-2xs'
                  : 'border-indigo-200 bg-white text-slate-700 hover:border-indigo-400 hover:text-indigo-700'
              }`}
            >
              <button
                type="button"
                onClick={() => onApplyPreset(preset)}
                className="px-2.5 py-0.5 font-medium"
              >
                {preset.label}
              </button>
              {!preset.isDefault && (
                <button
                  type="button"
                  aria-label={`移除最愛條件 ${preset.label}`}
                  onClick={() => onRemovePreset(preset.id)}
                  className={`mr-1.5 rounded-full p-0.5 transition ${
                    active ? 'hover:bg-indigo-500' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                  }`}
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          );
        })}

        {isAdding ? (
          <form onSubmit={handleCreate} className="inline-flex items-center gap-1.5">
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="輸入最愛條件名稱（如：台中 T0 建商）"
              className="w-52 rounded-full border border-indigo-300 bg-white px-3 py-1 text-xs outline-none focus:border-indigo-500"
              autoFocus
            />
            <button
              type="submit"
              className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              儲存
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAdding(false);
                setNewLabel('');
              }}
              className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-50"
            >
              取消
            </button>
          </form>
        ) : (
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAdding(true)}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-indigo-300 bg-white px-3 py-1 text-xs font-medium text-indigo-700 transition hover:border-indigo-500 hover:bg-indigo-50"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              儲存目前條件為最愛
            </button>
            <button
              type="button"
              onClick={onResetDefaults}
              title="重設回預設最愛條件（新莊市區＋台中全區）"
              className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-slate-500 transition hover:bg-white hover:text-slate-800"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden sm:inline">重設預設</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
