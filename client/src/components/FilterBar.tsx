import { zodResolver } from '@hookform/resolvers/zod';
import { Car, Radar, RefreshCw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import type {
  AreaOption,
  BuilderGroup,
  BuilderTierInfo,
  CityGroup,
  SearchFilters,
  SubareaOption,
} from '../types/housing';
import { BuilderFilterPopover } from './BuilderFilterPopover';

const numericFilterSchema = z.object({
  keyword: z.string().max(80),
  minPrice: z.string(),
  maxPrice: z.string(),
  minPing: z.string(),
  maxPing: z.string(),
  maxAge: z.string(),
});

type NumericFilterForm = z.infer<typeof numericFilterSchema>;

interface FilterBarProps {
  readonly filters: SearchFilters;
  readonly cityGroups: readonly CityGroup[];
  readonly areas: readonly AreaOption[];
  readonly subareas: readonly SubareaOption[];
  readonly builderTiersCatalog: readonly BuilderTierInfo[];
  readonly builderGroupsCatalog: readonly BuilderGroup[];
  readonly isScanning: boolean;
  readonly onUpdateFilters: (patch: Partial<SearchFilters>) => void;
  readonly onTriggerScan: (forceRefresh?: boolean, overridePatch?: Partial<SearchFilters>) => void;
  readonly onResetFilters: () => void;
}

const ROOM_OPTIONS = [
  { value: 1, label: '1房' },
  { value: 2, label: '2房' },
  { value: 3, label: '3房' },
  { value: 4, label: '4房+' },
] as const;

const BUILDING_TYPE_OPTIONS = [
  { value: 0, label: '大樓/華廈' },
  { value: 4, label: '公寓' },
  { value: 3, label: '透天' },
] as const;

function parseOptionalPositive(val: string): number | undefined {
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  const num = Number(trimmed);
  return Number.isFinite(num) && num >= 0 ? num : undefined;
}

export function FilterBar({
  filters,
  cityGroups,
  areas,
  subareas,
  builderTiersCatalog,
  builderGroupsCatalog,
  isScanning,
  onUpdateFilters,
  onTriggerScan,
  onResetFilters,
}: FilterBarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const { register, handleSubmit, reset } = useForm<NumericFilterForm>({
    resolver: zodResolver(numericFilterSchema),
    defaultValues: {
      keyword: filters.keyword,
      minPrice: filters.minPrice !== undefined ? String(filters.minPrice) : '',
      maxPrice: filters.maxPrice !== undefined ? String(filters.maxPrice) : '',
      minPing: filters.minPing !== undefined ? String(filters.minPing) : '',
      maxPing: filters.maxPing !== undefined ? String(filters.maxPing) : '',
      maxAge: filters.maxAge !== undefined ? String(filters.maxAge) : '',
    },
  });

  useEffect(() => {
    reset({
      keyword: filters.keyword,
      minPrice: filters.minPrice !== undefined ? String(filters.minPrice) : '',
      maxPrice: filters.maxPrice !== undefined ? String(filters.maxPrice) : '',
      minPing: filters.minPing !== undefined ? String(filters.minPing) : '',
      maxPing: filters.maxPing !== undefined ? String(filters.maxPing) : '',
      maxAge: filters.maxAge !== undefined ? String(filters.maxAge) : '',
    });
  }, [
    filters.keyword,
    filters.minPrice,
    filters.maxPrice,
    filters.minPing,
    filters.maxPing,
    filters.maxAge,
    reset,
  ]);

  const onSubmitAdvanced = handleSubmit((data) => {
    const patch: Partial<SearchFilters> = {
      keyword: data.keyword.trim(),
      minPrice: parseOptionalPositive(data.minPrice),
      maxPrice: parseOptionalPositive(data.maxPrice),
      minPing: parseOptionalPositive(data.minPing),
      maxPing: parseOptionalPositive(data.maxPing),
      maxAge: parseOptionalPositive(data.maxAge),
    };
    onUpdateFilters(patch);
    onTriggerScan(false, patch);
  });

  const toggleRoom = (room: number) => {
    const exists = filters.rooms.includes(room);
    const next = exists
      ? filters.rooms.filter((r) => r !== room)
      : [...filters.rooms, room].sort((a, b) => a - b);
    onUpdateFilters({ rooms: next });
  };

  const toggleBuildingType = (type: number) => {
    const exists = filters.buildingTypes.includes(type);
    const next = exists
      ? filters.buildingTypes.filter((t) => t !== type)
      : [...filters.buildingTypes, type];
    onUpdateFilters({ buildingTypes: next });
  };

  return (
    <section className="border-b border-slate-200 bg-white shadow-2xs">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-2 px-4 py-2.5">
        {/* Row 1: 3-level location cascade + rooms + keyword + primary 6-portal scan CTA */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="選擇縣市"
            value={filters.cityCode}
            onChange={(e) => onUpdateFilters({ cityCode: e.target.value, postCode: '', sid: '' })}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500"
          >
            {cityGroups.map((group) => (
              <optgroup key={group.part} label={group.part}>
                {group.cities.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <select
            aria-label="選擇行政區"
            value={filters.postCode}
            onChange={(e) => onUpdateFilters({ postCode: e.target.value, sid: '' })}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500"
          >
            <option value="">全區（不限行政區）</option>
            {areas.map((area) => (
              <option key={area.postCode} value={area.postCode}>
                {area.name}
              </option>
            ))}
          </select>

          <select
            aria-label="選擇生活圈"
            value={filters.sid}
            disabled={!filters.postCode || subareas.length === 0}
            onChange={(e) => onUpdateFilters({ sid: e.target.value })}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500 disabled:bg-slate-100 disabled:text-slate-400"
          >
            <option value="">全部生活圈</option>
            {subareas.map((sub) => (
              <option key={sub.id} value={String(sub.id)}>
                {sub.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1">
            {ROOM_OPTIONS.map((opt) => {
              const active = filters.rooms.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleRoom(opt.value)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <form onSubmit={onSubmitAdvanced} className="flex min-w-[180px] flex-1 items-center gap-1.5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                {...register('keyword')}
                type="text"
                placeholder="搜尋社區、建商、路名或關鍵字..."
                className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-800 outline-none focus:border-indigo-500"
              />
            </div>
          </form>

          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              showAdvanced
                ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            進階
          </button>

          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-3.5 w-3.5" />
            重設
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={isScanning}
              onClick={() => onTriggerScan(false)}
              className="relative inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <Radar className={`h-3.5 w-3.5 ${isScanning ? 'animate-spin' : ''}`} />
              {isScanning ? '掃描中…' : '重新掃描'}
            </button>
            <button
              type="button"
              disabled={isScanning}
              title="忽略快取，強制重新抓取最新物件"
              aria-label="強制重新整理六大平台"
              onClick={() => onTriggerScan(true)}
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isScanning ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Row 2: Tier 0-2 Builders & Subsidiaries + Building Type + Default-ON Parking */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
          <BuilderFilterPopover
            tiers={builderTiersCatalog}
            groups={builderGroupsCatalog}
            selectedTiers={filters.builderTiers}
            selectedBuilderIds={filters.builderIds}
            includeSubsidiaries={filters.includeSubsidiaries}
            onChange={(patch) => onUpdateFilters(patch)}
          />

          <div className="flex flex-wrap items-center gap-1.5">
            {BUILDING_TYPE_OPTIONS.map((opt) => {
              const active = filters.buildingTypes.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleBuildingType(opt.value)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? 'border-slate-800 bg-slate-800 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
            <button
              type="button"
              aria-pressed={filters.hasParking}
              title={
                filters.hasParking
                  ? '預設含車位條件，若不需要車位可點擊移除'
                  : '目前已移除車位限制，點擊可重新篩選含車位物件'
              }
              onClick={() => onUpdateFilters({ hasParking: !filters.hasParking })}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                filters.hasParking
                  ? 'border-emerald-600 bg-emerald-600 text-white shadow-2xs hover:bg-emerald-700'
                  : 'border-dashed border-slate-300 bg-slate-50 text-slate-500 hover:border-emerald-400 hover:text-emerald-700'
              }`}
            >
              <Car className="h-3.5 w-3.5" />
              {filters.hasParking ? '含車位（預設）' : '不限車位'}
              {filters.hasParking && <X className="ml-0.5 h-3 w-3 opacity-80" />}
            </button>
          </div>
        </div>

        {/* Row 3 (Collapsible): Price, Ping, Age */}
        {showAdvanced && (
          <form
            onSubmit={onSubmitAdvanced}
            className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="flex items-center gap-1.5 text-xs">
              <span className="w-14 shrink-0 font-semibold text-slate-600">總價(萬)</span>
              <input
                {...register('minPrice')}
                type="number"
                min={0}
                placeholder="最低"
                className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 outline-none focus:border-indigo-500"
              />
              <span className="text-slate-400">~</span>
              <input
                {...register('maxPrice')}
                type="number"
                min={0}
                placeholder="最高"
                className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <span className="w-14 shrink-0 font-semibold text-slate-600">坪數(坪)</span>
              <input
                {...register('minPing')}
                type="number"
                min={0}
                placeholder="最小"
                className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 outline-none focus:border-indigo-500"
              />
              <span className="text-slate-400">~</span>
              <input
                {...register('maxPing')}
                type="number"
                min={0}
                placeholder="最大"
                className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <span className="w-14 shrink-0 font-semibold text-slate-600">屋齡上限</span>
              <input
                {...register('maxAge')}
                type="number"
                min={0}
                placeholder="如：15 年內"
                className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                套用並掃描
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
