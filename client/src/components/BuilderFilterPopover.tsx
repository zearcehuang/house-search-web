import { Award, Check, ChevronDown, MapPin, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { BuilderGroup, BuilderTier, BuilderTierInfo } from '../types/housing';
import { getBuilderTierMeta } from '../utils/formatters';

interface BuilderFilterPopoverProps {
  readonly regionLabel?: string;
  readonly tiers: readonly BuilderTierInfo[];
  readonly groups: readonly BuilderGroup[];
  readonly selectedTiers: readonly BuilderTier[];
  readonly selectedBuilderIds: readonly string[];
  readonly includeSubsidiaries: boolean;
  readonly onChange: (patch: {
    readonly builderTiers?: readonly BuilderTier[];
    readonly builderIds?: readonly string[];
    readonly includeSubsidiaries?: boolean;
  }) => void;
}

export function BuilderFilterPopover({
  regionLabel,
  tiers,
  groups,
  selectedTiers,
  selectedBuilderIds,
  includeSubsidiaries,
  onChange,
}: BuilderFilterPopoverProps) {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<BuilderTier>('tier0');
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const toggleTier = (tier: BuilderTier) => {
    const exists = selectedTiers.includes(tier);
    const next = exists ? selectedTiers.filter((t) => t !== tier) : [...selectedTiers, tier];
    onChange({ builderTiers: next });
  };

  const toggleBuilderId = (id: string) => {
    const exists = selectedBuilderIds.includes(id);
    const next = exists
      ? selectedBuilderIds.filter((item) => item !== id)
      : [...selectedBuilderIds, id];
    onChange({ builderIds: next });
  };

  const groupsInTab = useMemo(
    () => groups.filter((g) => g.tier === activeTab),
    [groups, activeTab]
  );

  const activeTierInfo = useMemo(
    () => tiers.find((t) => t.id === activeTab),
    [tiers, activeTab]
  );

  const selectedCount = selectedTiers.length + selectedBuilderIds.length;
  const prefixLabel = regionLabel ? `${regionLabel}品牌建商` : '品牌建商';

  const summaryLabel = useMemo(() => {
    if (selectedCount === 0) return `${prefixLabel}：不限`;
    const parts: string[] = [];
    if (selectedTiers.length > 0) {
      parts.push(selectedTiers.map((t) => getBuilderTierMeta(t).shortLabel).join('・'));
    }
    if (selectedBuilderIds.length > 0) {
      parts.push(`指定 ${selectedBuilderIds.length} 家`);
    }
    return `${prefixLabel}：${parts.join(' + ')}`;
  }, [prefixLabel, selectedCount, selectedTiers, selectedBuilderIds]);

  return (
    <div ref={containerRef} className="relative inline-flex items-center gap-1">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
          selectedCount > 0
            ? 'border-indigo-600 bg-indigo-50 text-indigo-800 shadow-2xs hover:bg-indigo-100'
            : open
              ? 'border-indigo-400 bg-indigo-50/60 text-indigo-700'
              : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-slate-900'
        }`}
      >
        <Award className={`h-3.5 w-3.5 ${selectedCount > 0 ? 'text-indigo-600' : 'text-amber-600'}`} />
        <span>{summaryLabel}</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {selectedCount > 0 && (
        <button
          type="button"
          aria-label="清除品牌建商條件"
          title="恢復為不限建商"
          onClick={() => onChange({ builderTiers: [], builderIds: [] })}
          className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {open && (
        <div className="absolute top-full left-0 z-[900] mt-2 w-[min(92vw,680px)] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
          <div className="mb-3 flex items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  {prefixLabel}篩選（選填・預設不限）
                </h3>
                {regionLabel && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                    <MapPin className="h-3 w-3" />
                    依目前區域獨立分級：{regionLabel}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                各區域採獨立 T0～T2 口碑分級，不共用同一套等級；切換縣市時自動對應當地建商表。
              </p>
            </div>
            <button
              type="button"
              aria-label="關閉品牌建商視窗"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Tier quick toggles + subsidiary checkbox inside popover */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['tier0', 'tier1', 'tier2'] as const).map((tier) => {
                const meta = getBuilderTierMeta(tier);
                const active = selectedTiers.includes(tier);
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => toggleTier(tier)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                      active
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                    }`}
                  >
                    {meta.shortLabel} {tier === 'tier0' ? '頂級' : tier === 'tier1' ? '一線' : '中堅'}
                  </button>
                );
              })}

              <label className="ml-2 inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-slate-700 select-none">
                <input
                  type="checkbox"
                  checked={includeSubsidiaries}
                  onChange={(e) => onChange({ includeSubsidiaries: e.target.checked })}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                含子公司
              </label>
            </div>

            {selectedCount > 0 && (
              <button
                type="button"
                onClick={() => onChange({ builderTiers: [], builderIds: [] })}
                className="text-xs font-semibold text-rose-600 hover:underline"
              >
                清除（不限建商）
              </button>
            )}
          </div>

          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
            <div className="flex gap-1.5">
              {tiers.map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setActiveTab(tier.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    activeTab === tier.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>
            {activeTierInfo && (
              <span className="text-[11px] text-slate-500">{activeTierInfo.description}</span>
            )}
          </div>

          <div className="grid max-h-72 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {groupsInTab.map((group) => {
              const checked = selectedBuilderIds.includes(group.id);
              const tierSelected = selectedTiers.includes(group.tier);
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => toggleBuilderId(group.id)}
                  className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition ${
                    checked
                      ? 'border-indigo-500 bg-indigo-50/70'
                      : tierSelected
                        ? 'border-amber-200 bg-amber-50/40 hover:border-indigo-300'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      {group.name}
                      {group.stockCode && (
                        <span className="ml-1 font-normal text-slate-400">({group.stockCode})</span>
                      )}
                    </span>
                    <span
                      className={`flex h-4 w-4 items-center justify-center rounded border ${
                        checked
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" />}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">{group.description}</p>
                  {group.subsidiaries.length > 0 && (
                    <p className="mt-1 text-[11px] text-indigo-700">
                      子公司／關聯：{group.subsidiaries.map((s) => s.name).join('、')}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
