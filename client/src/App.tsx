import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { resolveLocationByCoordinates } from './api/housingApi';
import { scanPortals, toStandardListing } from './api/portalApi';
import { CompareModal } from './components/CompareModal';
import { FavoritePresetsBar } from './components/FavoritePresetsBar';
import { FavoritesDrawer } from './components/FavoritesDrawer';
import { FilterBar } from './components/FilterBar';
import { Header } from './components/Header';
import { HousingMap } from './components/HousingMap';
import { ListingDetailDrawer } from './components/ListingDetailDrawer';
import { PortalResultsPanel } from './components/PortalResultsPanel';
import { useFavoritePresets } from './hooks/useFavoritePresets';
import { useFavorites } from './hooks/useFavorites';
import {
  useAreasQuery,
  useBuildersQuery,
  useCitiesQuery,
  usePortalsCatalogQuery,
  useSubareasQuery,
} from './hooks/useHousingQueries';
import { DEFAULT_FILTERS, useSearchFilters } from './hooks/useSearchFilters';
import type {
  FavoritePreset,
  Listing,
  MapCenterView,
  MapFlyTarget,
  MapLayerMode,
  SearchFilters,
} from './types/housing';
import type { AggregatedPortalListing, PortalScanResponse } from './types/portal';
import { CITY_MAP_CENTERS } from './utils/formatters';

const FILTER_RESCAN_DEBOUNCE_MS = 400;
const MAP_PAN_RESOLVE_DEBOUNCE_MS = 700;

function buildServerScanSignature(f: SearchFilters): string {
  return JSON.stringify({
    cityCode: f.cityCode,
    postCode: f.postCode,
    rooms: f.rooms,
    buildingTypes: f.buildingTypes,
    builderTiers: f.builderTiers,
    builderIds: f.builderIds,
    includeSubsidiaries: f.includeSubsidiaries,
    minPrice: f.minPrice,
    maxPrice: f.maxPrice,
    minPing: f.minPing,
    maxPing: f.maxPing,
    maxAge: f.maxAge,
    hasParking: f.hasParking,
    keyword: f.keyword.trim(),
    portals: [...f.portals].sort(),
    excludeNonResidential: f.excludeNonResidential,
    source: f.source,
  });
}

function sortPortalItems(
  items: readonly AggregatedPortalListing[],
  sortBy: SearchFilters['sortBy']
): AggregatedPortalListing[] {
  const list = [...items];
  switch (sortBy) {
    case 'price_asc':
      return list.sort((a, b) => a.minPrice - b.minPrice);
    case 'price_desc':
      return list.sort((a, b) => b.minPrice - a.minPrice);
    case 'unit_price_asc':
      return list.sort((a, b) => (a.unitPrice ?? 9999) - (b.unitPrice ?? 9999));
    case 'portal_count':
      return list.sort((a, b) => b.portalCount - a.portalCount || a.minPrice - b.minPrice);
    case 'newest':
    default:
      return list.sort(
        (a, b) =>
          Number(b.isNew) - Number(a.isNew) ||
          Number(b.isPriceDropped) - Number(a.isPriceDropped) ||
          b.portalCount - a.portalCount
      );
  }
}

export function App() {
  const { filters, updateFilters, replaceFilters } = useSearchFilters();
  const { presets, addPreset, removePreset, resetDefaults } = useFavoritePresets();
  const {
    favorites,
    isFavorite,
    toggleFavorite,
    compareItems,
    isComparing,
    toggleCompare,
    clearCompare,
  } = useFavorites();

  const initialCityView = CITY_MAP_CENTERS[filters.cityCode] ?? CITY_MAP_CENTERS.F;
  const [flyTarget, setFlyTarget] = useState<MapFlyTarget>({
    center: initialCityView.center,
    zoom: initialCityView.zoom,
    nonce: 0,
  });
  const currentViewRef = useRef<{ center: readonly [number, number]; zoom: number }>({
    center: initialCityView.center,
    zoom: initialCityView.zoom,
  });

  const [autoSyncMap, setAutoSyncMap] = useState(true);
  const [mapLayerMode, setMapLayerMode] = useState<MapLayerMode>('listings');
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  const [scanResponse, setScanResponse] = useState<PortalScanResponse | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const scanSeqRef = useRef(0);
  const mapResolveTimerRef = useRef<number | null>(null);
  const mapResolveSeqRef = useRef(0);
  const hasMountedRef = useRef(false);

  const buildersQuery = useBuildersQuery();
  const citiesQuery = useCitiesQuery();
  const areasQuery = useAreasQuery(filters.cityCode);
  const subareasQuery = useSubareasQuery(filters.postCode);
  const portalsQuery = usePortalsCatalogQuery();

  const flyMapTo = useCallback((center: readonly [number, number], zoom: number) => {
    currentViewRef.current = { center, zoom };
    setFlyTarget((prev) => ({ center, zoom, nonce: prev.nonce + 1 }));
  }, []);

  const runScan = useCallback(async (targetFilters: SearchFilters, forceRefresh = false) => {
    const seq = ++scanSeqRef.current;
    setIsScanning(true);
    setScanError(null);
    const requestFilters: SearchFilters = {
      ...targetFilters,
      newOnly: false,
      priceDropOnly: false,
      multiPortalOnly: false,
    };
    try {
      const data = await scanPortals(requestFilters, forceRefresh);
      if (seq !== scanSeqRef.current) return;
      setScanResponse(data);
    } catch (err) {
      if (seq !== scanSeqRef.current) return;
      setScanError(err instanceof Error ? err.message : '無法完成六大平台掃描');
    } finally {
      if (seq === scanSeqRef.current) {
        setIsScanning(false);
      }
    }
  }, []);

  // Auto-scan on initial load immediately, and debounce 400ms on subsequent filter changes.
  const serverSignature = useMemo(() => buildServerScanSignature(filters), [filters]);
  const latestFiltersRef = useRef(filters);
  latestFiltersRef.current = filters;

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      void runScan(latestFiltersRef.current, false);
      return;
    }
    const timer = window.setTimeout(() => {
      void runScan(latestFiltersRef.current, false);
    }, FILTER_RESCAN_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [serverSignature, runScan]);

  // Clean up pending map resolve timer on unmount.
  useEffect(() => {
    return () => {
      if (mapResolveTimerRef.current !== null) {
        window.clearTimeout(mapResolveTimerRef.current);
      }
    };
  }, []);

  const resolveAndSyncLocation = useCallback(
    async (view: MapCenterView) => {
      currentViewRef.current = { center: [view.lat, view.lng], zoom: view.zoom };
      const reqSeq = ++mapResolveSeqRef.current;
      try {
        const resolved = await resolveLocationByCoordinates(view.lat, view.lng, view.zoom);
        if (reqSeq !== mapResolveSeqRef.current) return;
        const curr = latestFiltersRef.current;
        if (resolved.cityCode !== curr.cityCode || resolved.postCode !== curr.postCode) {
          // Update location filters without forcing the map to fly away from the user's panned view.
          updateFilters({
            cityCode: resolved.cityCode,
            postCode: resolved.postCode,
            sid: '',
          });
        }
      } catch {
        // Ignore transient coordinate-resolve errors while dragging
      }
    },
    [updateFilters]
  );

  const handleMapViewportChange = useCallback(
    (view: MapCenterView) => {
      if (mapResolveTimerRef.current !== null) {
        window.clearTimeout(mapResolveTimerRef.current);
      }
      mapResolveTimerRef.current = window.setTimeout(() => {
        void resolveAndSyncLocation(view);
      }, MAP_PAN_RESOLVE_DEBOUNCE_MS);
    },
    [resolveAndSyncLocation]
  );

  const activeRegionLabel = useMemo(() => {
    let cityName = '';
    for (const group of citiesQuery.data?.items ?? []) {
      const hit = group.cities.find((c) => c.code === filters.cityCode);
      if (hit) {
        cityName = hit.name;
        break;
      }
    }
    const areaName = filters.postCode
      ? areasQuery.data?.items.find((a) => a.postCode === filters.postCode)?.name ?? ''
      : '全區';
    return `${cityName || '台灣'} ${areaName}`.trim();
  }, [citiesQuery.data, areasQuery.data, filters.cityCode, filters.postCode]);

  // Client-side quick toggles (newOnly, priceDropOnly, multiPortalOnly) & sorting.
  const displayedPortalItems = useMemo(() => {
    const raw = scanResponse?.items ?? [];
    const filtered = raw.filter((item) => {
      if (filters.newOnly && !item.isNew) return false;
      if (filters.priceDropOnly && !item.isPriceDropped) return false;
      if (filters.multiPortalOnly && item.portalCount < 2) return false;
      return true;
    });
    return sortPortalItems(filtered, filters.sortBy);
  }, [
    scanResponse,
    filters.newOnly,
    filters.priceDropOnly,
    filters.multiPortalOnly,
    filters.sortBy,
  ]);

  const mapListings = useMemo(
    () => displayedPortalItems.map((item) => toStandardListing(item)),
    [displayedPortalItems]
  );

  const handleUpdateFilters = (patch: Partial<SearchFilters>) => {
    if (patch.cityCode && patch.cityCode !== filters.cityCode) {
      const nextCityView = CITY_MAP_CENTERS[patch.cityCode] ?? CITY_MAP_CENTERS.F;
      flyMapTo(nextCityView.center, nextCityView.zoom);
    } else if (patch.postCode !== undefined && patch.postCode !== filters.postCode) {
      const areaHit = areasQuery.data?.items.find((a) => a.postCode === patch.postCode);
      if (areaHit) {
        flyMapTo([areaHit.lat, areaHit.lng], 14);
      } else {
        const cityView = CITY_MAP_CENTERS[filters.cityCode] ?? CITY_MAP_CENTERS.F;
        flyMapTo(cityView.center, Math.min(cityView.zoom, 12));
      }
    } else if (patch.sid !== undefined && patch.sid !== filters.sid && patch.sid) {
      const subHit = subareasQuery.data?.items.find((s) => String(s.id) === patch.sid);
      if (subHit) {
        flyMapTo([subHit.lat, subHit.lng], 15);
      }
    }
    updateFilters(patch);
  };

  const handleTriggerScan = (forceRefresh = false, overridePatch?: Partial<SearchFilters>) => {
    const merged: SearchFilters = overridePatch ? { ...filters, ...overridePatch } : filters;
    void runScan(merged, forceRefresh);
  };

  const handleApplyPreset = (preset: FavoritePreset) => {
    flyMapTo(preset.mapCenter, preset.mapZoom);
    const next: SearchFilters = {
      ...DEFAULT_FILTERS,
      source: filters.source,
      sortBy: filters.sortBy,
      portals: filters.portals,
      excludeNonResidential: filters.excludeNonResidential,
      ...preset.filters,
    };
    replaceFilters(next);
  };

  const handleResetFilters = () => {
    flyMapTo(CITY_MAP_CENTERS.F.center, CITY_MAP_CENTERS.F.zoom);
    replaceFilters({ ...DEFAULT_FILTERS, source: filters.source });
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-50">
      <Header
        dataSourceMode={filters.source}
        resolvedSource={scanResponse?.dataSource}
        cached={scanResponse?.cached}
        mobileView={mobileView}
        favoriteCount={favorites.length}
        compareCount={compareItems.length}
        onChangeDataSource={(source) => updateFilters({ source })}
        onToggleMobileView={setMobileView}
        onOpenFavorites={() => setFavoritesOpen(true)}
        onOpenCompare={() => setCompareOpen(true)}
      />

      <FavoritePresetsBar
        presets={presets}
        currentFilters={filters}
        onApplyPreset={handleApplyPreset}
        onSaveCurrentAsPreset={(label) =>
          addPreset(label, filters, currentViewRef.current.center, currentViewRef.current.zoom)
        }
        onRemovePreset={removePreset}
        onResetDefaults={resetDefaults}
      />

      <FilterBar
        filters={filters}
        cityGroups={citiesQuery.data?.items ?? []}
        areas={areasQuery.data?.items ?? []}
        subareas={subareasQuery.data?.items ?? []}
        builderTiersCatalog={buildersQuery.data?.tiers ?? []}
        builderGroupsCatalog={buildersQuery.data?.groups ?? []}
        isScanning={isScanning}
        onUpdateFilters={handleUpdateFilters}
        onTriggerScan={handleTriggerScan}
        onResetFilters={handleResetFilters}
      />

      {/* Unified Split Workspace: Left 6-Portal Deduplicated List / Right Free NLSC Map */}
      <main className="mx-auto grid min-h-0 w-full max-w-[1600px] flex-1 grid-cols-1 lg:grid-cols-12">
        <div
          className={`min-h-0 border-r border-slate-200 lg:col-span-6 xl:col-span-6 ${
            mobileView === 'list' ? 'block' : 'hidden lg:block'
          }`}
        >
          <PortalResultsPanel
            filters={filters}
            activeRegionLabel={activeRegionLabel}
            portalsCatalog={portalsQuery.data ?? []}
            scanResponse={scanResponse}
            displayedItems={displayedPortalItems}
            isScanning={isScanning}
            errorMessage={scanError}
            highlightedId={highlightedId}
            isFavorite={isFavorite}
            isComparing={isComparing}
            onUpdateFilters={handleUpdateFilters}
            onExpandToFullCity={() => handleUpdateFilters({ postCode: '', sid: '' })}
            onHoverListing={setHighlightedId}
            onSelectListing={setSelectedListing}
            onToggleFavorite={toggleFavorite}
            onToggleCompare={toggleCompare}
          />
        </div>

        <div
          className={`min-h-0 lg:col-span-6 xl:col-span-6 ${
            mobileView === 'map' ? 'block' : 'hidden lg:block'
          }`}
        >
          <HousingMap
            flyTarget={flyTarget}
            listings={mapListings}
            layerMode={mapLayerMode}
            highlightedId={highlightedId}
            autoSyncMap={autoSyncMap}
            activeRegionLabel={activeRegionLabel}
            onToggleAutoSync={() => setAutoSyncMap((prev) => !prev)}
            onLayerModeChange={setMapLayerMode}
            onMapViewportChange={handleMapViewportChange}
            onManualScanViewport={(view) => void resolveAndSyncLocation(view)}
            onSelectListing={setSelectedListing}
          />
        </div>
      </main>

      <ListingDetailDrawer
        listing={selectedListing}
        isFavorite={selectedListing ? isFavorite(selectedListing.id) : false}
        isComparing={selectedListing ? isComparing(selectedListing.id) : false}
        onClose={() => setSelectedListing(null)}
        onToggleFavorite={toggleFavorite}
        onToggleCompare={toggleCompare}
      />

      <FavoritesDrawer
        open={favoritesOpen}
        items={favorites}
        onClose={() => setFavoritesOpen(false)}
        onSelectListing={setSelectedListing}
        onRemoveFavorite={toggleFavorite}
      />

      <CompareModal
        open={compareOpen}
        items={compareItems}
        onClose={() => setCompareOpen(false)}
        onRemoveItem={toggleCompare}
        onClearAll={clearCompare}
        onSelectListing={setSelectedListing}
      />
    </div>
  );
}

export default App;
