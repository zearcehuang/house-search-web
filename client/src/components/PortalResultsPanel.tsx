import {
  AlertCircle,
  Car,
  Expand,
  ExternalLink,
  Layers,
  Radar,
  ShieldCheck,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import type { Listing, SearchFilters } from '../types/housing';
import type {
  AggregatedPortalListing,
  PortalId,
  PortalMeta,
  PortalScanResponse,
  PortalSortOption,
  PortalStatus,
} from '../types/portal';
import { PortalListingCard } from './PortalListingCard';

interface PortalResultsPanelProps {
  readonly filters: SearchFilters;
  readonly activeRegionLabel: string;
  readonly portalsCatalog: readonly PortalMeta[];
  readonly scanResponse: PortalScanResponse | null;
  readonly displayedItems: readonly AggregatedPortalListing[];
  readonly isScanning: boolean;
  readonly errorMessage: string | null;
  readonly highlightedId: string | null;
  readonly isFavorite: (id: string) => boolean;
  readonly isComparing: (id: string) => boolean;
  readonly onUpdateFilters: (patch: Partial<SearchFilters>) => void;
  readonly onExpandToFullCity: () => void;
  readonly onHoverListing: (id: string | null) => void;
  readonly onSelectListing: (listing: Listing) => void;
  readonly onToggleFavorite: (listing: Listing) => void;
  readonly onToggleCompare: (listing: Listing) => void;
}

const PORTAL_SHORT_FALLBACK: Readonly<Record<PortalId, string>> = {
  '591': '591',
  rakuya: '樂屋網',
  sinyi: '信義',
  yungching: '永慶',
  etwarm: '東森',
  hbhousing: '住商',
};

function getStatusPillMeta(status?: PortalStatus): { readonly label: string; readonly cls: string } {
  if (!status) return { label: '掃描中', cls: 'bg-slate-100 text-slate-500' };
  switch (status.status) {
    case 'live':
      return { label: `${status.fetchedCount}筆`, cls: 'bg-emerald-100 text-emerald-800' };
    case 'mock':
      return { label: `範例${status.fetchedCount}筆`, cls: 'bg-indigo-100 text-indigo-800' };
    case 'blocked':
      return { label: 'CF保護', cls: 'bg-amber-100 text-amber-800' };
    case 'csr-only':
      return { label: '直連官網', cls: 'bg-slate-100 text-slate-600' };
    default:
      return { label: '逾時', cls: 'bg-rose-100 text-rose-700' };
  }
}

export function PortalResultsPanel({
  filters,
  activeRegionLabel,
  portalsCatalog,
  scanResponse,
  displayedItems,
  isScanning,
  errorMessage,
  highlightedId,
  isFavorite,
  isComparing,
  onUpdateFilters,
  onExpandToFullCity,
  onHoverListing,
  onSelectListing,
  onToggleFavorite,
  onToggleCompare,
}: PortalResultsPanelProps) {
  const statusById = new Map<PortalId, PortalStatus>(
    (scanResponse?.portalStatuses ?? []).map((s) => [s.id, s])
  );

  const portalList: readonly { id: PortalId; shortName: string; name: string }[] =
    portalsCatalog.length > 0
      ? portalsCatalog
      : (Object.keys(PORTAL_SHORT_FALLBACK) as PortalId[]).map((id) => ({
          id,
          shortName: PORTAL_SHORT_FALLBACK[id],
          name: PORTAL_SHORT_FALLBACK[id],
        }));

  const togglePortal = (id: PortalId) => {
    const exists = filters.portals.includes(id);
    if (exists && filters.portals.length === 1) return;
    const next = exists
      ? filters.portals.filter((p) => p !== id)
      : [...filters.portals, id];
    onUpdateFilters({ portals: next });
  };

  return (
    <section className="flex h-full flex-col bg-slate-50">
      {/* Compact 6-portal status & selection strip */}
      <div className="border-b border-slate-200 bg-white px-3.5 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {portalList.map((portal) => {
              const selected = filters.portals.includes(portal.id);
              const status = statusById.get(portal.id);
              const pill = getStatusPillMeta(status);
              return (
                <div
                  key={portal.id}
                  title={status?.message ?? `${portal.name} 掃描狀態`}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] transition ${
                    selected
                      ? 'border-indigo-200 bg-indigo-50/60 text-slate-800'
                      : 'border-slate-200 bg-slate-50 text-slate-400 opacity-75'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => togglePortal(portal.id)}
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

          <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-slate-600">
            <input
              type="checkbox"
              checked={filters.excludeNonResidential}
              onChange={(e) => onUpdateFilters({ excludeNonResidential: e.target.checked })}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            排除非住宅
          </label>
        </div>

        {/* Summary, quick client filters & sort */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-bold text-slate-900">
              {activeRegionLabel}・共 {displayedItems.length} 筆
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
              新物件 {scanResponse ? `(${scanResponse.newCount})` : ''}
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
              降價 {scanResponse ? `(${scanResponse.priceDropCount})` : ''}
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
              跨站 {scanResponse ? `(${scanResponse.multiPortalCount})` : ''}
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
      </div>

      {/* Results list */}
      <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
        {errorMessage && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-bold">六大平台掃描失敗</p>
              <p className="mt-0.5">{errorMessage}</p>
            </div>
          </div>
        )}

        {isScanning ? (
          Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div className="h-4 w-2/3 rounded bg-slate-200" />
              <div className="mt-3 h-3 w-1/2 rounded bg-slate-100" />
              <div className="mt-6 h-5 w-1/4 rounded bg-slate-200" />
            </div>
          ))
        ) : displayedItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <Radar className="h-10 w-10 text-slate-300" />
            <p className="mt-2 text-sm font-bold text-slate-800">
              {activeRegionLabel} 目前條件下無符合的待售物件
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-500">
              可一鍵擴大至全縣市搜尋、移除車位或品牌建商限制，亦可直接縮小地圖自動切換全縣市，或點擊上方各平台直連前往官網查看。
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {filters.postCode !== '' && (
                <button
                  type="button"
                  onClick={onExpandToFullCity}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Expand className="h-3.5 w-3.5" />
                  擴大至全縣市（全區）
                </button>
              )}
              {filters.hasParking && (
                <button
                  type="button"
                  onClick={() => onUpdateFilters({ hasParking: false })}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Car className="h-3.5 w-3.5" />
                  移除車位限制
                </button>
              )}
              {(filters.builderTiers.length > 0 || filters.builderIds.length > 0) && (
                <button
                  type="button"
                  onClick={() => onUpdateFilters({ builderTiers: [], builderIds: [] })}
                  className="rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  不限品牌建商
                </button>
              )}
              {filters.source !== 'mock' && (
                <button
                  type="button"
                  onClick={() => onUpdateFilters({ source: 'mock' })}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-400"
                >
                  切換 6 站離線範例資料
                </button>
              )}
            </div>
          </div>
        ) : (
          displayedItems.map((item) => (
            <PortalListingCard
              key={item.id}
              item={item}
              isFavorite={isFavorite(item.id)}
              isComparing={isComparing(item.id)}
              isHighlighted={highlightedId === item.id}
              onHover={onHoverListing}
              onSelect={onSelectListing}
              onToggleFavorite={onToggleFavorite}
              onToggleCompare={onToggleCompare}
            />
          ))
        )}
      </div>
    </section>
  );
}
