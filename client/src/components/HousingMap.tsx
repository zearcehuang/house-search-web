import L from 'leaflet';
import {
  AlertTriangle,
  Building2,
  Home,
  Navigation,
  PauseCircle,
  Radar,
  RotateCcw,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import {
  FALLBACK_BASE_MAP_ID,
  FREE_OVERLAY_LAYERS,
  getBaseMapById,
  type BaseMapId,
} from '../config/mapTiles';
import { useMapLayerPrefs } from '../hooks/useMapLayerPrefs';
import type {
  CommunityMapItem,
  Listing,
  MapCenterView,
  MapFlyTarget,
  MapLayerMode,
} from '../types/housing';
import { formatPrice, formatUnitPrice, getBuilderTierMeta } from '../utils/formatters';
import { MapLayerControl } from './MapLayerControl';

const TILE_ERROR_FALLBACK_THRESHOLD = 6;

interface HousingMapProps {
  readonly flyTarget: MapFlyTarget;
  readonly listings: readonly Listing[];
  readonly layerMode: MapLayerMode;
  readonly highlightedId: string | null;
  readonly autoSyncMap: boolean;
  readonly activeRegionLabel: string;
  readonly onToggleAutoSync: () => void;
  readonly onLayerModeChange: (mode: MapLayerMode) => void;
  readonly onMapViewportChange: (view: MapCenterView) => void;
  readonly onManualScanViewport: (view: MapCenterView) => void;
  readonly onSelectListing: (listing: Listing) => void;
}

function createPriceIcon(listing: Listing, highlighted: boolean): L.DivIcon {
  const tierClass = listing.builderMatch
    ? `tier-${listing.builderMatch.tier.replace('tier', '')}`
    : '';
  const tierPrefix = listing.builderMatch
    ? `<span>${getBuilderTierMeta(listing.builderMatch.tier).shortLabel}</span>`
    : '';
  const priceLabel = listing.totalPrice > 0 ? `${listing.totalPrice.toLocaleString('zh-TW')}萬` : '洽詢';

  return L.divIcon({
    className: 'custom-price-marker',
    html: `<div class="price-pill ${tierClass} ${highlighted ? 'highlighted' : ''}">${tierPrefix}<span>${priceLabel}</span></div>`,
    iconSize: [0, 0],
    iconAnchor: [36, 14],
  });
}

function createCommunityIcon(community: CommunityMapItem): L.DivIcon {
  const shortName = community.name.length > 8 ? `${community.name.slice(0, 8)}…` : community.name;
  return L.divIcon({
    className: 'custom-price-marker',
    html: `<div class="community-pill"><span>${shortName}</span><span class="count-badge">${community.salesCount}戶</span></div>`,
    iconSize: [0, 0],
    iconAnchor: [45, 14],
  });
}

function aggregateCommunities(listings: readonly Listing[]): CommunityMapItem[] {
  const grouped = new Map<string, Listing[]>();
  for (const item of listings) {
    const label = item.communityName.trim() || item.road.trim() || `${item.district}待售物件`;
    const key = `${item.city}|${item.district}|${label}`;
    const bucket = grouped.get(key) ?? [];
    bucket.push(item);
    grouped.set(key, bucket);
  }

  const results: CommunityMapItem[] = [];
  for (const [key, items] of grouped.entries()) {
    const first = items[0];
    const name = first.communityName.trim() || first.road.trim() || `${first.district}待售物件`;
    const avgLat = items.reduce((sum, l) => sum + l.latitude, 0) / items.length;
    const avgLng = items.reduce((sum, l) => sum + l.longitude, 0) / items.length;
    const validPrices = items.map((l) => l.totalPrice).filter((p) => p > 0);
    const validUnitPrices = items
      .map((l) => l.unitPrice)
      .filter((u): u is number => u !== null && u > 0);
    const avgUnitPrice =
      validUnitPrices.length > 0
        ? Number((validUnitPrices.reduce((s, v) => s + v, 0) / validUnitPrices.length).toFixed(1))
        : null;

    results.push({
      oid: key,
      name,
      city: first.city,
      area: first.district,
      address: first.road || `${first.city}${first.district}`,
      latitude: avgLat,
      longitude: avgLng,
      coordinateQuality: items.some((i) => i.coordinateQuality === 'exact') ? 'exact' : 'district',
      houseAge: first.houseAge,
      salesCount: items.length,
      minPrice: validPrices.length > 0 ? Math.min(...validPrices) : 0,
      avgUnitPrice,
      builderMatch: items.find((i) => i.builderMatch !== null)?.builderMatch ?? null,
    });
  }

  return results;
}

function MapViewportSync({
  flyTarget,
  onUserMoveEnd,
}: {
  readonly flyTarget: MapFlyTarget;
  readonly onUserMoveEnd: (view: MapCenterView) => void;
}) {
  const map = useMap();
  const lastNonceRef = useRef(flyTarget.nonce);
  const suppressUntilRef = useRef(0);

  useEffect(() => {
    if (flyTarget.nonce === lastNonceRef.current) return;
    lastNonceRef.current = flyTarget.nonce;
    // Suppress moveend emissions while Leaflet completes a programmatic fly/pan.
    suppressUntilRef.current = Date.now() + 900;
    map.setView([flyTarget.center[0], flyTarget.center[1]], flyTarget.zoom, { animate: true });
  }, [flyTarget, map]);

  useMapEvents({
    moveend: () => {
      if (Date.now() < suppressUntilRef.current) {
        return;
      }
      const c = map.getCenter();
      onUserMoveEnd({ lat: c.lat, lng: c.lng, zoom: map.getZoom() });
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
  activeRegionLabel,
  onToggleAutoSync,
  onLayerModeChange,
  onMapViewportChange,
  onManualScanViewport,
  onSelectListing,
}: HousingMapProps) {
  const [pendingView, setPendingView] = useState<MapCenterView | null>(null);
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

  const communities = useMemo(() => aggregateCommunities(validListings), [validListings]);

  return (
    <div className="relative isolate h-full w-full">
      {/* Top-left auto-sync toggle + active region badge */}
      <div className="absolute top-3 left-14 z-[420] flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          aria-pressed={autoSyncMap}
          onClick={() => {
            if (!autoSyncMap && pendingView) {
              onManualScanViewport(pendingView);
              setPendingView(null);
            }
            onToggleAutoSync();
          }}
          title={
            autoSyncMap
              ? '移動或縮放地圖後自動切換區域並重掃（點擊暫停）'
              : '已暫停隨地圖移動更新（點擊恢復自動更新）'
          }
          className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold shadow-md backdrop-blur-xs transition ${
            autoSyncMap
              ? 'border-emerald-300 bg-white/95 text-emerald-800 hover:bg-emerald-50'
              : 'border-slate-300 bg-white/95 text-slate-600 hover:bg-slate-100'
          }`}
        >
          {autoSyncMap ? (
            <>
              <Navigation className="h-3.5 w-3.5 text-emerald-600" />
              <span>隨地圖更新：開</span>
            </>
          ) : (
            <>
              <PauseCircle className="h-3.5 w-3.5 text-slate-500" />
              <span>隨地圖更新：暫停</span>
            </>
          )}
        </button>

        <span className="hidden rounded-xl border border-slate-200 bg-white/90 px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-sm sm:inline-flex">
          目前區域：{activeRegionLabel}
        </span>
      </div>

      {/* Bottom-center manual scan trigger (shown when auto-sync is paused and user panned) */}
      {!autoSyncMap && pendingView && (
        <div className="pointer-events-none absolute bottom-14 left-1/2 z-[400] -translate-x-1/2">
          <button
            type="button"
            onClick={() => {
              onManualScanViewport(pendingView);
              setPendingView(null);
            }}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-lg transition hover:bg-indigo-600"
          >
            <Radar className="h-3.5 w-3.5" />
            掃描目前地圖所在區域
          </button>
        </div>
      )}

      {/* Automatic fallback notice when primary free WMTS tiles fail */}
      {fallbackActive && !fallbackDismissed && (
        <div className="absolute top-14 left-1/2 z-[400] flex -translate-x-1/2 items-center gap-2 rounded-xl border border-amber-300 bg-amber-50/95 px-3 py-1.5 text-xs text-amber-900 shadow-md">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>國土測繪中心圖磚暫時無法載入，已自動切換為 OpenStreetMap 免費備援底圖。</span>
          <button
            type="button"
            onClick={() => handleSelectBaseMap(prefs.baseMapId)}
            className="inline-flex items-center gap-1 rounded-md bg-amber-200/70 px-2 py-0.5 font-semibold text-amber-950 hover:bg-amber-200"
          >
            <RotateCcw className="h-3 w-3" />
            重試
          </button>
          <button
            type="button"
            aria-label="關閉備援提示"
            onClick={() => setFallbackDismissed(true)}
            className="rounded p-0.5 text-amber-700 hover:bg-amber-200/60"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Top-right controls: data layer toggle + free basemap/overlay control */}
      <div className="absolute top-3 right-3 z-[420] flex items-center gap-2">
        <div className="flex rounded-xl border border-slate-200 bg-white/95 p-1 shadow-md backdrop-blur-xs">
          <button
            type="button"
            onClick={() => onLayerModeChange('listings')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
              layerMode === 'listings'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Home className="h-3.5 w-3.5" />
            待售 ({validListings.length})
          </button>
          <button
            type="button"
            onClick={() => onLayerModeChange('communities')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
              layerMode === 'communities'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            社區 ({communities.length})
          </button>
        </div>

        <MapLayerControl
          prefs={prefs}
          effectiveBaseMapId={effectiveBaseMapId}
          onSelectBaseMap={handleSelectBaseMap}
          onToggleOverlay={toggleOverlay}
          onChangeOpacity={setOverlayOpacity}
        />
      </div>

      {/* Bottom-left tier legend */}
      <div className="absolute bottom-4 left-3 z-[400] hidden items-center gap-2 rounded-xl border border-slate-200 bg-white/92 px-3 py-1.5 text-[11px] font-medium text-slate-700 shadow-sm sm:flex">
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-700" />
          T0
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-700" />
          T1
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-teal-700" />
          T2
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-800" />
          一般
        </span>
        <span className="border-l border-slate-200 pl-2 text-slate-500">
          底圖：{activeBaseMap.shortName}
        </span>
      </div>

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

        <MapViewportSync flyTarget={flyTarget} onUserMoveEnd={handleUserMoveEnd} />

        {layerMode === 'listings'
          ? validListings.map((listing) => (
              <Marker
                key={listing.id}
                position={[listing.latitude, listing.longitude]}
                icon={createPriceIcon(listing, highlightedId === listing.id)}
                eventHandlers={{ click: () => onSelectListing(listing) }}
              >
                <Popup>
                  <div className="w-56 space-y-1 text-xs">
                    <div className="font-bold text-slate-900">{listing.title}</div>
                    {listing.builderMatch && (
                      <div className="font-semibold text-indigo-700">
                        {getBuilderTierMeta(listing.builderMatch.tier).shortLabel}{' '}
                        {listing.builderMatch.groupName}
                        {listing.builderMatch.isSubsidiary
                          ? `（${listing.builderMatch.matchedEntity}）`
                          : ''}
                      </div>
                    )}
                    <div className="font-bold text-rose-600">
                      {formatPrice(listing.totalPrice)} · {formatUnitPrice(listing.unitPrice)}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      來源：{listing.agencyName}
                      {listing.coordinateQuality === 'district' ? '（行政區約略定位）' : ''}
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectListing(listing)}
                      className="mt-1 w-full rounded-md bg-indigo-600 py-1 text-center font-semibold text-white"
                    >
                      查看詳情
                    </button>
                  </div>
                </Popup>
              </Marker>
            ))
          : communities.map((comm) => (
              <Marker
                key={comm.oid}
                position={[comm.latitude, comm.longitude]}
                icon={createCommunityIcon(comm)}
              >
                <Popup>
                  <div className="w-56 space-y-1 text-xs">
                    <div className="text-sm font-bold text-slate-900">{comm.name}</div>
                    <div className="text-slate-500">{comm.address}</div>
                    <div className="grid grid-cols-2 gap-1 pt-1">
                      <div>掃描戶數：{comm.salesCount} 戶</div>
                      <div>屋齡：{comm.houseAge ?? '--'} 年</div>
                      <div>最低總價：{formatPrice(comm.minPrice)}</div>
                      <div>平均單價：{comm.avgUnitPrice ? `${comm.avgUnitPrice} 萬/坪` : '--'}</div>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
      </MapContainer>
    </div>
  );
}
