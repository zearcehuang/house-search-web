import { ExternalLink, Layers, ShieldCheck, Sparkles, TrendingDown, X } from 'lucide-react';
import type { SearchFilters, SubareaOption } from '../types/housing';
import {
  DIRECT_LINK_PORTAL_IDS,
  LIVE_PORTAL_IDS,
  type PortalId,
  type PortalMeta,
  type PortalScanResponse,
  type PortalSortOption,
  type PortalStatus,
} from '../types/portal';
import { OtherPortalsMenu } from './OtherPortalsMenu';

interface PortalStatusStripProps {
  readonly filters: SearchFilters;
  readonly activeRegionLabel: string;
  readonly activeSubarea?: SubareaOption;
  readonly mapBoundsOnly: boolean;
  readonly portalsCatalog: readonly PortalMeta[];
  readonly scanResponse: PortalScanResponse | null;
  readonly displayedCount: number;
  readonly newCount: number;
  readonly priceDropCount: number;
  readonly multiPortalCount: number;
  readonly isScanning: boolean;
  readonly progressPercent: number;
  readonly onUpdateFilters: (patch: Partial<SearchFilters>) => void;
  readonly onDisableMapBoundsOnly: () => void;
}

const PORTAL_SHORT_FALLBACK: Readonly<Record<PortalId, string>> = {
  '591': '591',
  housefun: '好房網',
  houseprice: '5168',
  hbhousing: '住商',
  rakuya: '樂屋網',
  sinyi: '信義',
  yungching: '永慶',
  etwarm: '東森',
};

function getLivePillMeta(
  status: PortalStatus | undefined,
  isScanning: boolean
): { readonly label: string; readonly cls: string } {
  if (!status || (isScanning && status.fetchedCount === 0 && (status.pagesFetched ?? 0) === 0)) {
    return { label: '載入中', cls: 'bg-indigo-100 text-indigo-700 animate-pulse' };
  }
  switch (status.status) {
    case 'live':
      return {
        label: `${status.fetchedCount}筆${status.cached ? '⚡' : ''}`,
        cls: 'bg-emerald-100 text-emerald-800',
      };
    case 'mock':
      return { label: `範例${status.fetchedCount}筆`, cls: 'bg-indigo-100 text-indigo-800' };
    case 'blocked':
      return { label: '防護', cls: 'bg-amber-100 text-amber-800' };
    case 'csr-only':
      return { label: '0筆', cls: 'bg-slate-100 text-slate-500' };
    default:
      return { label: '逾時', cls: 'bg-rose-100 text-rose-700' };
  }
}

export function PortalStatusStrip({
  filters,
  activeRegionLabel,
  activeSubarea,
  mapBoundsOnly,
  portalsCatalog,
  scanResponse,
  displayedCount,
  newCount,
  priceDropCount,
  multiPortalCount,
  isScanning,
  progressPercent,
  onUpdateFilters,
  onDisableMapBoundsOnly,
}: PortalStatusStripProps) {
  const statusById = new Map<PortalId, PortalStatus>(
    (scanResponse?.portalStatuses ?? []).map((s) => [s.id, s])
  );

  const livePortalIds =
    filters.source === 'mock'
      ? portalsCatalog.length > 0
        ? portalsCatalog.map((p) => p.id)
        : [...LIVE_PORTAL_IDS, ...DIRECT_LINK_PORTAL_IDS]
      : LIVE_PORTAL_IDS;

  const livePortals = livePortalIds.map((id) => {
    const meta = portalsCatalog.find((p) => p.id === id);
    return {
      id,
      shortName: meta?.shortName ?? PORTAL_SHORT_FALLBACK[id],
      name: meta?.name ?? PORTAL_SHORT_FALLBACK[id],
    };
  });

  const directLinkStatuses: PortalStatus[] =
    filters.source === 'mock'
      ? []
      : DIRECT_LINK_PORTAL_IDS.map((id) => statusById.get(id)).filter(
          (s): s is PortalStatus => Boolean(s?.searchUrl)
        );

  const toggleLivePortal = (id: PortalId) => {
    const selectedLive = filters.portals.filter((p) => livePortalIds.includes(p));
    const exists = filters.portals.includes(id);
    if (exists && selectedLive.length <= 1) return;
    const next = exists
      ? filters.portals.filter((p) => p !== id)
      : [...filters.portals, id];
    onUpdateFilters({ portals: next });
  };

  const activeChips: Array<{ readonly key: string; readonly label: string; readonly onClear: () => void }> = [];
  if (activeSubarea) {
    activeChips.push({
      key: 'subarea',
      label: `生活圈：${activeSubarea.name}`,
      onClear: () => onUpdateFilters({ sid: '' }),
    });
  }
  if (mapBoundsOnly) {
    activeChips.push({
      key: 'bounds',
      label: '只看地圖畫面內',
      onClear: onDisableMapBoundsOnly,
    });
  }
  if (filters.keyword.trim()) {
    activeChips.push({
      key: 'keyword',
      label: `關鍵字：${filters.keyword.trim()}`,
      onClear: () => onUpdateFilters({ keyword: '' }),
    });
  }

  return (
    <div className="relative border-b border-slate-200 bg-white px-3.5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1">
          {livePortals.map((portal) => {
            const selected = filters.portals.includes(portal.id);
            const status = statusById.get(portal.id);
            const pill = getLivePillMeta(status, isScanning && selected);
            return (
              <div
                key={portal.id}
                title={status?.message ?? `${portal.name} 掃描狀態`}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] transition ${
                  selected
                    ? 'border-indigo-200 bg-indigo-50/60 text-slate-800'
                    : 'border-slate-200 bg-slate-50 text-slate-400 opacity-70'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleLivePortal(portal.id)}
                  className="font-bold hover:text-indigo-700"
                >
                  {portal.shortName}
                </button>
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${pill.cls}`}>
                  {pill.label}
                </span>
                {status?.searchUrl && (
                  <a
                    href={status.searchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`前往${portal.name}官網查看同條件物件`}
                    title={`前往${portal.name}官網查看同條件物件`}
                    className="text-slate-400 hover:text-indigo-600"
                  >
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <OtherPortalsMenu portals={directLinkStatuses} />
          <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-slate-600">
            <input
              type="checkbox"
              checked={filters.excludeNonResidential}
              onChange={(e) => onUpdateFilters({ excludeNonResidential: e.target.checked })}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span className="hidden sm:inline">排除非住宅</span>
          </label>
        </div>
      </div>

      {/* Summary, quick client filters & sort */}
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-100 pt-1.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-bold text-slate-900">
            {activeRegionLabel}・共 {displayedCount} 筆
          </span>

          <button
            type="button"
            onClick={() => onUpdateFilters({ newOnly: !filters.newOnly })}
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition ${
              filters.newOnly
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-400'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            新物件 ({newCount})
          </button>

          <button
            type="button"
            onClick={() => onUpdateFilters({ priceDropOnly: !filters.priceDropOnly })}
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition ${
              filters.priceDropOnly
                ? 'border-rose-600 bg-rose-600 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:border-rose-400'
            }`}
          >
            <TrendingDown className="h-3 w-3" />
            降價 ({priceDropCount})
          </button>

          <button
            type="button"
            onClick={() => onUpdateFilters({ multiPortalOnly: !filters.multiPortalOnly })}
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition ${
              filters.multiPortalOnly
                ? 'border-indigo-600 bg-indigo-600 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-400'
            }`}
          >
            <Layers className="h-3 w-3" />
            跨站 ({multiPortalCount})
          </button>
        </div>

        <select
          aria-label="排序方式"
          value={filters.sortBy}
          onChange={(e) => onUpdateFilters({ sortBy: e.target.value as PortalSortOption })}
          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 outline-none focus:border-indigo-500"
        >
          <option value="newest">最新發現優先</option>
          <option value="price_asc">總價低 → 高</option>
          <option value="price_desc">總價高 → 低</option>
          <option value="unit_price_asc">單價低 → 高</option>
          <option value="portal_count">跨平台數多 → 少</option>
        </select>
      </div>

      {/* Active context chips (subarea, map bounds, keyword) */}
      {activeChips.length > 0 && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onClear}
              className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100"
            >
              <span>{chip.label}</span>
              <X className="h-3 w-3" />
            </button>
          ))}
        </div>
      )}

      {/* Progressive SSE loading bar (keeps existing items visible without skeleton flashing) */}
      {isScanning && (
        <div
          role="progressbar"
          aria-label="掃描進度"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="absolute right-0 bottom-0 left-0 h-0.5 overflow-hidden bg-indigo-100"
        >
          <div
            className="h-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      )}
    </div>
  );
}
