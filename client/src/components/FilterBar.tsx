import { Car, RefreshCw, RotateCcw, Search, X } from 'lucide-react';
import type {
  AreaOption,
  BuilderGroup,
  BuilderTierInfo,
  CityGroup,
  SearchFilters,
  SubareaOption,
} from '../types/housing';
import { BuilderFilterPopover } from './BuilderFilterPopover';
import { QuickRangePopover, type RangePreset } from './QuickRangePopover';

interface FilterBarProps {
  readonly filters: SearchFilters;
  readonly cityGroups: readonly CityGroup[];
  readonly areas: readonly AreaOption[];
  readonly subareas: readonly SubareaOption[];
  readonly builderRegionLabel?: string;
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

const PRICE_PRESETS: readonly RangePreset[] = [
  { label: '不限', min: undefined, max: undefined },
  { label: '1000萬以下', min: undefined, max: 1000 },
  { label: '1000~1500萬', min: 1000, max: 1500 },
  { label: '1500~2500萬', min: 1500, max: 2500 },
  { label: '2500~4000萬', min: 2500, max: 4000 },
  { label: '4000萬以上', min: 4000, max: undefined },
];

const PING_PRESETS: readonly RangePreset[] = [
  { label: '不限', min: undefined, max: undefined },
  { label: '20坪以下', min: undefined, max: 20 },
  { label: '20~35坪', min: 20, max: 35 },
  { label: '35~50坪', min: 35, max: 50 },
  { label: '50坪以上', min: 50, max: undefined },
];

const AGE_PRESETS: readonly RangePreset[] = [
  { label: '不限', max: undefined },
  { label: '5年內', max: 5 },
  { label: '10年內', max: 10 },
  { label: '20年內', max: 20 },
  { label: '30年內', max: 30 },
];

export function FilterBar({
  filters,
  cityGroups,
  areas,
  subareas,
  builderRegionLabel,
  builderTiersCatalog,
  builderGroupsCatalog,
  isScanning,
  onUpdateFilters,
  onTriggerScan,
  onResetFilters,
}: FilterBarProps) {
  const showSubareaSelect = Boolean(filters.postCode && subareas.length > 0);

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
      <div className="mx-auto flex max-w-[1600px] flex-col gap-1.5 px-3.5 py-2">
        {/* Row 1: Location cascade (auto-hides subarea when none) + rooms + instant keyword + refresh */}
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            aria-label="選擇縣市"
            value={filters.cityCode}
            onChange={(e) => onUpdateFilters({ cityCode: e.target.value, postCode: '', sid: '' })}
            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500"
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
            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500"
          >
            <option value="">全區（不限行政區）</option>
            {areas.map((area) => (
              <option key={area.postCode} value={area.postCode}>
                {area.name}
              </option>
            ))}
          </select>

          {showSubareaSelect && (
            <select
              aria-label="選擇生活圈"
              value={filters.sid}
              onChange={(e) => onUpdateFilters({ sid: e.target.value })}
              className={`rounded-lg border px-2 py-1 text-xs font-medium outline-none focus:border-indigo-500 ${
                filters.sid
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-800'
                  : 'border-slate-300 bg-white text-slate-800'
              }`}
            >
              <option value="">全部生活圈</option>
              {subareas.map((sub) => (
                <option key={sub.id} value={String(sub.id)}>
                  {sub.name}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center gap-1">
            {ROOM_OPTIONS.map((opt) => {
              const active = filters.rooms.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleRoom(opt.value)}
                  className={`rounded-lg border px-2 py-1 text-xs font-semibold transition ${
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

          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              aria-label="搜尋關鍵字"
              value={filters.keyword}
              onChange={(e) => onUpdateFilters({ keyword: e.target.value })}
              placeholder="即時篩選社區、建商、路名或關鍵字..."
              className="w-full rounded-lg border border-slate-300 bg-white py-1 pr-7 pl-8 text-xs text-slate-800 outline-none focus:border-indigo-500"
            />
            {filters.keyword && (
              <button
                type="button"
                aria-label="清除關鍵字"
                onClick={() => onUpdateFilters({ keyword: '' })}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={isScanning}
            title="忽略快取，強制向公開平台重新抓取最新資料"
            aria-label="強制重新整理"
            onClick={() => onTriggerScan(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isScanning ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{isScanning ? '更新中' : '重新抓取'}</span>
          </button>

          <button
            type="button"
            onClick={onResetFilters}
            title="重設所有篩選條件"
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">重設</span>
          </button>
        </div>

        {/* Row 2: Instant Quick-Range Popovers (Price, Ping, Age) + Builders + Building Type + Parking */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-1.5">
          <QuickRangePopover
            label="總價"
            unit="萬"
            min={filters.minPrice}
            max={filters.maxPrice}
            presets={PRICE_PRESETS}
            onChange={({ min, max }) => onUpdateFilters({ minPrice: min, maxPrice: max })}
          />

          <QuickRangePopover
            label="坪數"
            unit="坪"
            min={filters.minPing}
            max={filters.maxPing}
            presets={PING_PRESETS}
            onChange={({ min, max }) => onUpdateFilters({ minPing: min, maxPing: max })}
          />

          <QuickRangePopover
            label="屋齡"
            unit="年"
            max={filters.maxAge}
            singleMaxOnly
            presets={AGE_PRESETS}
            onChange={({ max }) => onUpdateFilters({ maxAge: max })}
          />

          <BuilderFilterPopover
            regionLabel={builderRegionLabel}
            tiers={builderTiersCatalog}
            groups={builderGroupsCatalog}
            selectedTiers={filters.builderTiers}
            selectedBuilderIds={filters.builderIds}
            includeSubsidiaries={filters.includeSubsidiaries}
            onChange={(patch) => onUpdateFilters(patch)}
          />

          <div className="ml-auto flex flex-wrap items-center gap-1">
            {BUILDING_TYPE_OPTIONS.map((opt) => {
              const active = filters.buildingTypes.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleBuildingType(opt.value)}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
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
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                filters.hasParking
                  ? 'border-emerald-600 bg-emerald-600 text-white shadow-2xs hover:bg-emerald-700'
                  : 'border-dashed border-slate-300 bg-slate-50 text-slate-500 hover:border-emerald-400 hover:text-emerald-700'
              }`}
            >
              <Car className="h-3 w-3" />
              {filters.hasParking ? '含車位' : '不限車位'}
              {filters.hasParking && <X className="ml-0.5 h-3 w-3 opacity-80" />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
