import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import {
  FALLBACK_BASE_MAP_ID,
  FREE_OVERLAY_LAYERS,
  getBaseMapById,
  type BaseMapId,
} from '../config/mapTiles';
import { useMapLayerPrefs } from '../hooks/useMapLayerPrefs';
import type {
  Listing,
  MapBounds,
  MapCenterView,
  MapFlyTarget,
  MapLayerMode,
} from '../types/housing';
import { clusterListings, type ListingMarkerCluster } from '../utils/mapCluster';
import { aggregateCommunities } from '../utils/mapMarkers';
import { MapControlsOverlay } from './MapControlsOverlay';
import { MapMarkersLayer } from './MapMarkersLayer';

const TILE_ERROR_FALLBACK_THRESHOLD = 6;

interface HousingMapProps {
  readonly flyTarget: MapFlyTarget;
  readonly listings: readonly Listing[];
  readonly layerMode: MapLayerMode;
  readonly highlightedId: string | null;
  readonly autoSyncMap: boolean;
  readonly mapBoundsOnly: boolean;
  readonly activeRegionLabel: string;
  readonly onToggleAutoSync: () => void;
  readonly onToggleMapBoundsOnly: () => void;
  readonly onLayerModeChange: (mode: MapLayerMode) => void;
  readonly onMapViewportChange: (view: MapCenterView) => void;
  readonly onMapBoundsUpdate: (bounds: MapBounds) => void;
  readonly onManualScanViewport: (view: MapCenterView) => void;
  readonly onHoverListing: (id: string | null) => void;
  readonly onFocusListingInList: (id: string) => void;
  readonly onSelectListing: (listing: Listing) => void;
}

function readMapBounds(map: ReturnType<typeof useMap>): MapBounds {
  const b = map.getBounds();
  return {
    south: b.getSouth(),
    west: b.getWest(),
    north: b.getNorth(),
    east: b.getEast(),
  };
}

function MapController({
  flyTarget,
  clusterExpandTarget,
  onUserMoveEnd,
  onZoomChange,
  onBoundsReady,
}: {
  readonly flyTarget: MapFlyTarget;
  readonly clusterExpandTarget: { readonly cluster: ListingMarkerCluster; readonly nonce: number } | null;
  readonly onUserMoveEnd: (view: MapCenterView) => void;
  readonly onZoomChange: (zoom: number) => void;
  readonly onBoundsReady: (bounds: MapBounds) => void;
}) {
  const map = useMap();
  const lastNonceRef = useRef(flyTarget.nonce);
  const lastClusterNonceRef = useRef(0);
  const suppressUntilRef = useRef(0);

  useEffect(() => {
    onZoomChange(map.getZoom());
    onBoundsReady(readMapBounds(map));
  }, [map, onZoomChange, onBoundsReady]);

  useEffect(() => {
    if (flyTarget.nonce === lastNonceRef.current) return;
    lastNonceRef.current = flyTarget.nonce;
    suppressUntilRef.current = Date.now() + 900;
    map.setView([flyTarget.center[0], flyTarget.center[1]], flyTarget.zoom, { animate: true });
    window.setTimeout(() => {
      onZoomChange(map.getZoom());
      onBoundsReady(readMapBounds(map));
    }, 350);
  }, [flyTarget, map, onZoomChange, onBoundsReady]);

  useEffect(() => {
    if (!clusterExpandTarget || clusterExpandTarget.nonce === lastClusterNonceRef.current) return;
    lastClusterNonceRef.current = clusterExpandTarget.nonce;
    const { cluster } = clusterExpandTarget;
    suppressUntilRef.current = Date.now() + 900;
    const latSpan = cluster.bounds.north - cluster.bounds.south;
    const lngSpan = cluster.bounds.east - cluster.bounds.west;
    if (latSpan > 0.0005 || lngSpan > 0.0005) {
      map.fitBounds(
        [
          [cluster.bounds.south, cluster.bounds.west],
          [cluster.bounds.north, cluster.bounds.east],
        ],
        { padding: [60, 60], maxZoom: 17, animate: true }
      );
    } else {
      map.setView([cluster.latitude, cluster.longitude], Math.min(map.getZoom() + 2, 17), {
        animate: true,
      });
    }
  }, [clusterExpandTarget, map]);

  useMapEvents({
    zoomend: () => {
      onZoomChange(map.getZoom());
      onBoundsReady(readMapBounds(map));
    },
    moveend: () => {
      const bounds = readMapBounds(map);
      onBoundsReady(bounds);
      if (Date.now() < suppressUntilRef.current) return;
      const c = map.getCenter();
      onUserMoveEnd({ lat: c.lat, lng: c.lng, zoom: map.getZoom(), bounds });
    },
  });

  return null;
}

export function HousingMap({
  flyTarget,
  listings,
  layerMode,
  highlightedId,
  autoSyncMap,
  mapBoundsOnly,
  activeRegionLabel,
  onToggleAutoSync,
  onToggleMapBoundsOnly,
  onLayerModeChange,
  onMapViewportChange,
  onMapBoundsUpdate,
  onManualScanViewport,
  onHoverListing,
  onFocusListingInList,
  onSelectListing,
}: HousingMapProps) {
  const [pendingView, setPendingView] = useState<MapCenterView | null>(null);
  const [currentZoom, setCurrentZoom] = useState(flyTarget.zoom);
  const [clusterExpandTarget, setClusterExpandTarget] = useState<{
    readonly cluster: ListingMarkerCluster;
    readonly nonce: number;
  } | null>(null);
  const { prefs, setBaseMapId, toggleOverlay, setOverlayOpacity } = useMapLayerPrefs();
  const [fallbackActive, setFallbackActive] = useState(false);
  const [fallbackDismissed, setFallbackDismissed] = useState(false);
  const consecutiveErrorsRef = useRef(0);

  const effectiveBaseMapId: BaseMapId = fallbackActive ? FALLBACK_BASE_MAP_ID : prefs.baseMapId;
  const activeBaseMap = useMemo(() => getBaseMapById(effectiveBaseMapId), [effectiveBaseMapId]);
  const activeOverlays = useMemo(
    () => FREE_OVERLAY_LAYERS.filter((o) => prefs.enabledOverlays.includes(o.id)),
    [prefs.enabledOverlays]
  );

  const handleSelectBaseMap = useCallback(
    (id: BaseMapId) => {
      consecutiveErrorsRef.current = 0;
      setFallbackActive(false);
      setFallbackDismissed(false);
      setBaseMapId(id);
    },
    [setBaseMapId]
  );

  const handleTileLoad = useCallback(() => {
    consecutiveErrorsRef.current = 0;
  }, []);

  const handleTileError = useCallback(() => {
    if (effectiveBaseMapId === FALLBACK_BASE_MAP_ID) return;
    consecutiveErrorsRef.current += 1;
    if (consecutiveErrorsRef.current >= TILE_ERROR_FALLBACK_THRESHOLD) {
      setFallbackActive(true);
      setFallbackDismissed(false);
    }
  }, [effectiveBaseMapId]);

  const tileEventHandlers = useMemo(
    () => ({ tileload: handleTileLoad, tileerror: handleTileError }),
    [handleTileLoad, handleTileError]
  );

  const handleUserMoveEnd = useCallback(
    (view: MapCenterView) => {
      if (autoSyncMap) {
        setPendingView(null);
        onMapViewportChange(view);
      } else {
        setPendingView(view);
      }
    },
    [autoSyncMap, onMapViewportChange]
  );

  const validListings = useMemo(
    () =>
      listings.filter(
        (item) => Number.isFinite(item.latitude) && Number.isFinite(item.longitude) && item.latitude > 20
      ),
    [listings]
  );

  const markerClusters = useMemo(
    () => clusterListings(validListings, currentZoom, highlightedId),
    [validListings, currentZoom, highlightedId]
  );

  const communities = useMemo(() => aggregateCommunities(validListings), [validListings]);

  return (
    <div className="relative isolate h-full w-full">
      <MapControlsOverlay
        autoSyncMap={autoSyncMap}
        mapBoundsOnly={mapBoundsOnly}
        pendingView={pendingView}
        activeRegionLabel={activeRegionLabel}
        layerMode={layerMode}
        listingsCount={validListings.length}
        communitiesCount={communities.length}
        fallbackVisible={fallbackActive && !fallbackDismissed}
        activeBaseMapShortName={activeBaseMap.shortName}
        effectiveBaseMapId={effectiveBaseMapId}
        prefs={prefs}
        onToggleAutoSync={() => {
          if (!autoSyncMap && pendingView) {
            onManualScanViewport(pendingView);
            setPendingView(null);
          }
          onToggleAutoSync();
        }}
        onToggleMapBoundsOnly={onToggleMapBoundsOnly}
        onManualScan={() => {
          if (pendingView) {
            onManualScanViewport(pendingView);
            setPendingView(null);
          }
        }}
        onLayerModeChange={onLayerModeChange}
        onSelectBaseMap={handleSelectBaseMap}
        onToggleOverlay={toggleOverlay}
        onChangeOpacity={setOverlayOpacity}
        onRetryBaseMap={() => handleSelectBaseMap(prefs.baseMapId)}
        onDismissFallback={() => setFallbackDismissed(true)}
      />

      <MapContainer
        center={[flyTarget.center[0], flyTarget.center[1]]}
        zoom={flyTarget.zoom}
        className="h-full w-full"
        scrollWheelZoom
      >
        <TileLayer
          key={activeBaseMap.id}
          attribution={activeBaseMap.attribution}
          url={activeBaseMap.url}
          maxZoom={activeBaseMap.maxZoom}
          minZoom={activeBaseMap.minZoom}
          eventHandlers={tileEventHandlers}
        />

        {activeOverlays.map((overlay) => (
          <TileLayer
            key={overlay.id}
            attribution={overlay.attribution}
            url={overlay.url}
            maxZoom={overlay.maxZoom}
            minZoom={overlay.minZoom}
            opacity={prefs.overlayOpacity}
            zIndex={200}
          />
        ))}

        <MapController
          flyTarget={flyTarget}
          clusterExpandTarget={clusterExpandTarget}
          onUserMoveEnd={handleUserMoveEnd}
          onZoomChange={setCurrentZoom}
          onBoundsReady={onMapBoundsUpdate}
        />

        <MapMarkersLayer
          layerMode={layerMode}
          clusters={markerClusters}
          communities={communities}
          highlightedId={highlightedId}
          onExpandCluster={(cluster) =>
            setClusterExpandTarget((prev) => ({ cluster, nonce: (prev?.nonce ?? 0) + 1 }))
          }
          onHoverListing={onHoverListing}
          onFocusListingInList={onFocusListingInList}
          onSelectListing={onSelectListing}
        />
      </MapContainer>
    </div>
  );
}
