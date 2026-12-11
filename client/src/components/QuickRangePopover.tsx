import { ChevronDown, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export interface RangePreset {
  readonly label: string;
  readonly min?: number;
  readonly max?: number;
}

interface QuickRangePopoverProps {
  readonly label: string;
  readonly unit: string;
  readonly min?: number;
  readonly max?: number;
  readonly singleMaxOnly?: boolean;
  readonly presets: readonly RangePreset[];
  readonly onChange: (next: { readonly min?: number; readonly max?: number }) => void;
}

function parseOptionalNum(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const n = Number(trimmed);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function formatSummary(
  label: string,
  unit: string,
  min?: number,
  max?: number,
  singleMaxOnly = false
): string {
  if (min === undefined && max === undefined) return label;
  if (singleMaxOnly && max !== undefined) return `${max}${unit}內`;
  if (min !== undefined && max !== undefined) return `${min}~${max}${unit}`;
  if (min !== undefined) return `${min}${unit}以上`;
  return `${max}${unit}以下`;
}

export function QuickRangePopover({
  label,
  unit,
  min,
  max,
  singleMaxOnly = false,
  presets,
  onChange,
}: QuickRangePopoverProps) {
  const [open, setOpen] = useState(false);
  const [minText, setMinText] = useState(min !== undefined ? String(min) : '');
  const [maxText, setMaxText] = useState(max !== undefined ? String(max) : '');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMinText(min !== undefined ? String(min) : '');
    setMaxText(max !== undefined ? String(max) : '');
  }, [min, max]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const isActive = min !== undefined || max !== undefined;
  const summary = formatSummary(label, unit, min, max, singleMaxOnly);

  const commitCustom = (nextMinRaw: string, nextMaxRaw: string) => {
    const parsedMin = singleMaxOnly ? undefined : parseOptionalNum(nextMinRaw);
    const parsedMax = parseOptionalNum(nextMaxRaw);
    onChange({ min: parsedMin, max: parsedMax });
  };

  return (
    <div ref={containerRef} className="relative">
      <div
        className={`inline-flex items-center rounded-full border text-xs font-medium transition ${
          isActive
            ? 'border-indigo-600 bg-indigo-50 text-indigo-800'
            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
        }`}
      >
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className="inline-flex items-center gap-1 px-2.5 py-1"
        >
          <span>{summary}</span>
          <ChevronDown className={`h-3 w-3 transition ${open ? 'rotate-180' : ''}`} />
        </button>
        {isActive && (
          <button
            type="button"
            aria-label={`清除${label}條件`}
            onClick={(e) => {
              e.stopPropagation();
              onChange({ min: undefined, max: undefined });
            }}
            className="mr-1 rounded-full p-0.5 text-indigo-500 hover:bg-indigo-100 hover:text-indigo-800"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute top-full left-0 z-50 mt-1.5 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              {label}（{unit}）
            </span>
            {isActive && (
              <button
                type="button"
                onClick={() => {
                  onChange({ min: undefined, max: undefined });
                  setOpen(false);
                }}
                className="text-[11px] font-medium text-slate-500 hover:text-indigo-600"
              >
                清除
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {presets.map((preset) => {
              const selected = preset.min === min && preset.max === max;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    onChange({ min: preset.min, max: preset.max });
                    setOpen(false);
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                    selected
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 border-t border-slate-100 pt-2.5">
            <p className="mb-1.5 text-[11px] text-slate-500">自訂範圍（即時生效）</p>
            <div className="flex items-center gap-1.5 text-xs">
              {!singleMaxOnly && (
                <>
                  <input
                    type="number"
                    min={0}
                    aria-label={`${label}下限`}
                    value={minText}
                    onChange={(e) => {
                      setMinText(e.target.value);
                      commitCustom(e.target.value, maxText);
                    }}
                    placeholder="最低"
                    className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs outline-none focus:border-indigo-500"
                  />
                  <span className="text-slate-400">~</span>
                </>
              )}
              <input
                type="number"
                min={0}
                aria-label={`${label}上限`}
                value={maxText}
                onChange={(e) => {
                  setMaxText(e.target.value);
                  commitCustom(minText, e.target.value);
                }}
                placeholder={singleMaxOnly ? `最高 ${unit}` : '最高'}
                className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
