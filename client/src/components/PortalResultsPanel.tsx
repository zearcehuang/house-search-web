import { AlertCircle, Car, ChevronDown, Expand, Loader2, MapPin, Radar } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { Listing, SearchFilters, SubareaOption } from '../types/housing';
import type { AggregatedPortalListing, PortalMeta, PortalScanResponse } from '../types/portal';
import { PortalListingCard } from './PortalListingCard';
import { PortalStatusStrip } from './PortalStatusStrip';

interface PortalResultsPanelProps {
  readonly filters: SearchFilters;
  readonly activeRegionLabel: string;
  readonly activeSubarea?: SubareaOption;
  readonly mapBoundsOnly: boolean;
  readonly portalsCatalog: readonly PortalMeta[];
  readonly scanResponse: PortalScanResponse | null;
  readonly displayedItems: readonly AggregatedPortalListing[];
  readonly newCount: number;
  readonly priceDropCount: number;
  readonly multiPortalCount: number;
  readonly isScanning: boolean;
  readonly isLoadingMore: boolean;
  readonly progressPercent: number;
  readonly maxPages: number;
  readonly maxAllowedPages: number;
  readonly canLoadMore: boolean;
  readonly errorMessage: string | null;
  readonly highlightedId: string | null;
  readonly scrollToId: string | null;
  readonly isFavorite: (id: string) => boolean;
  readonly isComparing: (id: string) => boolean;
  readonly onUpdateFilters: (patch: Partial<SearchFilters>) => void;
  readonly onDisableMapBoundsOnly: () => void;
  readonly onExpandToFullCity: () => void;
  readonly onLoadMorePages: () => void;
  readonly onHoverListing: (id: string | null) => void;
  readonly onSelectListing: (listing: Listing) => void;
  readonly onToggleFavorite: (listing: Listing) => void;
  readonly onToggleCompare: (listing: Listing) => void;
}

export function PortalResultsPanel({
  filters,
  activeRegionLabel,
  activeSubarea,
  mapBoundsOnly,
  portalsCatalog,
  scanResponse,
  displayedItems,
  newCount,
  priceDropCount,
  multiPortalCount,
  isScanning,
  isLoadingMore,
  progressPercent,
  maxPages,
  maxAllowedPages,
  canLoadMore,
  errorMessage,
  highlightedId,
  scrollToId,
  isFavorite,
  isComparing,
  onUpdateFilters,
  onDisableMapBoundsOnly,
  onExpandToFullCity,
  onLoadMorePages,
  onHoverListing,
  onSelectListing,
  onToggleFavorite,
  onToggleCompare,
}: PortalResultsPanelProps) {
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  useEffect(() => {
    if (!scrollToId) return;
    const node = cardRefs.current.get(scrollToId);
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [scrollToId]);

  const showInitialSkeleton = isScanning && scanResponse === null;

  return (
    <section className="flex h-full flex-col bg-slate-50">
      <PortalStatusStrip
        filters={filters}
        activeRegionLabel={activeRegionLabel}
        activeSubarea={activeSubarea}
        mapBoundsOnly={mapBoundsOnly}
        portalsCatalog={portalsCatalog}
        scanResponse={scanResponse}
        displayedCount={displayedItems.length}
        newCount={newCount}
        priceDropCount={priceDropCount}
        multiPortalCount={multiPortalCount}
        isScanning={isScanning}
        progressPercent={progressPercent}
        onUpdateFilters={onUpdateFilters}
        onDisableMapBoundsOnly={onDisableMapBoundsOnly}
      />

      <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
        {errorMessage && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-bold">平台掃描發生異常</p>
              <p className="mt-0.5">{errorMessage}</p>
            </div>
          </div>
        )}

        {showInitialSkeleton ? (
          Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div className="h-4 w-2/3 rounded bg-slate-200" />
              <div className="mt-3 h-3 w-1/2 rounded bg-slate-100" />
              <div className="mt-6 h-5 w-1/4 rounded bg-slate-200" />
            </div>
          ))
        ) : displayedItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
            <Radar className="h-9 w-9 text-slate-300" />
            <p className="mt-2 text-sm font-bold text-slate-800">
              {activeRegionLabel} 目前條件下無符合的待售物件
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-500">
              可放寬生活圈、車位、預算或擴大至全縣市搜尋，亦可點右上角「其他平台直連」檢視官網物件。
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {activeSubarea && (
                <button
                  type="button"
                  onClick={() => onUpdateFilters({ sid: '' })}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  不限生活圈
                </button>
              )}
              {mapBoundsOnly && (
                <button
                  type="button"
                  onClick={onDisableMapBoundsOnly}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  關閉「只看地圖畫面內」
                </button>
              )}
              {filters.postCode !== '' && (
                <button
                  type="button"
                  onClick={onExpandToFullCity}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Expand className="h-3.5 w-3.5" />
                  擴大至全縣市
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
            </div>
          </div>
        ) : (
          <>
            {displayedItems.map((item) => (
              <div
                key={item.id}
                ref={(el) => {
                  if (el) cardRefs.current.set(item.id, el);
                  else cardRefs.current.delete(item.id);
                }}
              >
                <PortalListingCard
                  item={item}
                  isFavorite={isFavorite(item.id)}
                  isComparing={isComparing(item.id)}
                  isHighlighted={highlightedId === item.id}
                  onHover={onHoverListing}
                  onSelect={onSelectListing}
                  onToggleFavorite={onToggleFavorite}
                  onToggleCompare={onToggleCompare}
                />
              </div>
            ))}

            {canLoadMore && (
              <div className="pt-1 pb-3 text-center">
                <button
                  type="button"
                  disabled={isScanning}
                  onClick={onLoadMorePages}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-5 py-2 text-xs font-bold text-indigo-700 shadow-2xs transition hover:border-indigo-400 hover:bg-indigo-50 disabled:opacity-60"
                >
                  {isLoadingMore ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      正在載入更多分頁…
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3.5 w-3.5" />
                      載入更多物件（目前已抓第 1～{maxPages} 頁，最多 {maxAllowedPages} 頁）
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
