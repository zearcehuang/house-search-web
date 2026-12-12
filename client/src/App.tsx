import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { resolveLocationByCoordinates } from './api/housingApi';
import { toStandardListing } from './api/portalApi';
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
import { usePortalStreamScan } from './hooks/usePortalStreamScan';
import { DEFAULT_FILTERS, useSearchFilters } from './hooks/useSearchFilters';
import type {
  FavoritePreset,
  Listing,
  MapBounds,
  MapCenterView,
  MapFlyTarget,
  MapLayerMode,
  SearchFilters,
} from './types/housing';
import { CITY_MAP_CENTERS } from './utils/formatters';
import { filterAndSortPortalItems } from './utils/listingFilter';

const MAP_PAN_RESOLVE_DEBOUNCE_MS = 650;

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
  const [mapBoundsOnly, setMapBoundsOnly] = useState(false);
  const [mapBounds, setMapBounds] = useState<MapBounds | null>(null);
  const [mapLayerMode, setMapLayerMode] = useState<MapLayerMode>('listings');
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [scrollToId, setScrollToId] = useState<string | null>(null);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  const mapResolveTimerRef = useRef<number | null>(null);
  const mapResolveSeqRef = useRef(0);
  const latestFiltersRef = useRef(filters);
  latestFiltersRef.current = filters;

  const buildersQuery = useBuildersQuery();
  const citiesQuery = useCitiesQuery();
  const areasQuery = useAreasQuery(filters.cityCode);
  const subareasQuery = useSubareasQuery(filters.postCode);
  const portalsQuery = usePortalsCatalogQuery();

  const {
    scanResponse,
    isScanning,
    isLoadingMore,
    scanError,
    maxPages,
    maxAllowedPages,
    canLoadMore,
    progressPercent,
    triggerScan,
    loadMorePages,
  } = usePortalStreamScan(filters);

  const flyMapTo = useCallback((center: readonly [number, number], zoom: number) => {
    currentViewRef.current = { center, zoom };
    setFlyTarget((prev) => ({ center, zoom, nonce: prev.nonce + 1 }));
  }, []);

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
      if (view.bounds) setMapBounds(view.bounds);
      const reqSeq = ++mapResolveSeqRef.current;
      try {
        const resolved = await resolveLocationByCoordinates(view.lat, view.lng, view.zoom);
        if (reqSeq !== mapResolveSeqRef.current) return;
        const curr = latestFiltersRef.current;
        if (resolved.cityCode !== curr.cityCode || resolved.postCode !== curr.postCode) {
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
      if (view.bounds) setMapBounds(view.bounds);
      if (mapResolveTimerRef.current !== null) {
        window.clearTimeout(mapResolveTimerRef.current);
      }
      mapResolveTimerRef.current = window.setTimeout(() => {
        void resolveAndSyncLocation(view);
      }, MAP_PAN_RESOLVE_DEBOUNCE_MS);
    },
    [resolveAndSyncLocation]
  );

  const activeSubarea = useMemo(() => {
    if (!filters.sid) return undefined;
    return subareasQuery.data?.items.find((s) => String(s.id) === filters.sid);
  }, [filters.sid, subareasQuery.data]);

  // Resolve region-specific brand builder catalog from the currently selected city.
  const activeBuilderRegion = useMemo(() => {
    const regions = buildersQuery.data?.regions ?? [];
    if (regions.length > 0) {
      return (
        regions.find((r) => r.cityCodes.includes(filters.cityCode)) ??
        regions.find((r) => r.id === 'national') ??
        regions[0]
      );
    }
    return undefined;
  }, [buildersQuery.data?.regions, filters.cityCode]);

  // When switching across builder regions, preserve T0-T2 tier selections but drop builderIds not in the new region.
  useEffect(() => {
    if (!activeBuilderRegion || filters.builderIds.length === 0) return;
    const validIds = new Set(activeBuilderRegion.groups.map((g) => g.id));
    const pruned = filters.builderIds.filter((id) => validIds.has(id));
    if (pruned.length !== filters.builderIds.length) {
      updateFilters({ builderIds: pruned });
    }
  }, [activeBuilderRegion, filters.builderIds, updateFilters]);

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

  // Instant 0ms client-side filtering & sorting (keyword, builders, ping, age, subarea, map bounds).
  const filteredResult = useMemo(
    () =>
      filterAndSortPortalItems(scanResponse?.items ?? [], filters, {
        activeSubarea,
        mapBoundsOnly,
        mapBounds,
      }),
    [scanResponse?.items, filters, activeSubarea, mapBoundsOnly, mapBounds]
  );

  // Map shows all items matching filters (ignoring mapBoundsOnly so markers remain visible when panning).
  const mapSourceResult = useMemo(
    () =>
      mapBoundsOnly
        ? filterAndSortPortalItems(scanResponse?.items ?? [], filters, {
            activeSubarea,
            mapBoundsOnly: false,
          })
        : filteredResult,
    [mapBoundsOnly, scanResponse?.items, filters, activeSubarea, filteredResult]
  );

  const mapListings = useMemo(
    () => mapSourceResult.items.map((item) => toStandardListing(item)),
    [mapSourceResult.items]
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

  const handleFocusListingInList = useCallback((id: string) => {
    setHighlightedId(id);
    setScrollToId(id);
  }, []);

  const handleSelectListingFromList = useCallback(
    (listing: Listing) => {
      setSelectedListing(listing);
      setHighlightedId(listing.id);
      if (listing.coordinateQuality === 'exact' && listing.latitude > 20) {
        flyMapTo([listing.latitude, listing.longitude], Math.max(currentViewRef.current.zoom, 15));
      }
    },
    [flyMapTo]
  );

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
    setMapBoundsOnly(false);
    flyMapTo(CITY_MAP_CENTERS.F.center, CITY_MAP_CENTERS.F.zoom);
    replaceFilters({ ...DEFAULT_FILTERS, source: filters.source });
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-50">
      <Header
        dataSourceMode={filters.source}
        resolvedSource={scanResponse?.dataSource}
        cached={scanResponse?.cached}
        isScanning={isScanning}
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
        builderRegionLabel={activeBuilderRegion?.label}
        builderTiersCatalog={activeBuilderRegion?.tiers ?? buildersQuery.data?.tiers ?? []}
        builderGroupsCatalog={activeBuilderRegion?.groups ?? buildersQuery.data?.groups ?? []}
        isScanning={isScanning}
        onUpdateFilters={handleUpdateFilters}
        onTriggerScan={triggerScan}
        onResetFilters={handleResetFilters}
      />

      <main className="mx-auto grid min-h-0 w-full max-w-[1600px] flex-1 grid-cols-1 lg:grid-cols-12">
        <div
          className={`min-h-0 border-r border-slate-200 lg:col-span-6 xl:col-span-6 ${
            mobileView === 'list' ? 'block' : 'hidden lg:block'
          }`}
        >
          <PortalResultsPanel
            filters={filters}
            activeRegionLabel={activeRegionLabel}
            activeSubarea={activeSubarea}
            mapBoundsOnly={mapBoundsOnly}
            portalsCatalog={portalsQuery.data ?? []}
            scanResponse={scanResponse}
            displayedItems={filteredResult.items}
            newCount={filteredResult.newCount}
            priceDropCount={filteredResult.priceDropCount}
            multiPortalCount={filteredResult.multiPortalCount}
            isScanning={isScanning}
            isLoadingMore={isLoadingMore}
            progressPercent={progressPercent}
            maxPages={maxPages}
            maxAllowedPages={maxAllowedPages}
            canLoadMore={canLoadMore}
            errorMessage={scanError}
            highlightedId={highlightedId}
            scrollToId={scrollToId}
            isFavorite={isFavorite}
            isComparing={isComparing}
            onUpdateFilters={handleUpdateFilters}
            onDisableMapBoundsOnly={() => setMapBoundsOnly(false)}
            onExpandToFullCity={() => handleUpdateFilters({ postCode: '', sid: '' })}
            onLoadMorePages={loadMorePages}
            onHoverListing={setHighlightedId}
            onSelectListing={handleSelectListingFromList}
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
            mapBoundsOnly={mapBoundsOnly}
            activeRegionLabel={activeRegionLabel}
            onToggleAutoSync={() => setAutoSyncMap((prev) => !prev)}
            onToggleMapBoundsOnly={() => setMapBoundsOnly((prev) => !prev)}
            onLayerModeChange={setMapLayerMode}
            onMapViewportChange={handleMapViewportChange}
            onMapBoundsUpdate={setMapBounds}
            onManualScanViewport={(view) => void resolveAndSyncLocation(view)}
            onHoverListing={setHighlightedId}
            onFocusListingInList={handleFocusListingInList}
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
