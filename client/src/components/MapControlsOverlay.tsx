import {
  AlertTriangle,
  Building2,
  Home,
  Navigation,
  PauseCircle,
  Radar,
  RotateCcw,
  ScanSearch,
  X,
} from 'lucide-react';
import type { BaseMapId, MapLayerPrefs, OverlayId } from '../config/mapTiles';
import type { MapCenterView, MapLayerMode } from '../types/housing';
import { MapLayerControl } from './MapLayerControl';

interface MapControlsOverlayProps {
  readonly autoSyncMap: boolean;
  readonly mapBoundsOnly: boolean;
  readonly pendingView: MapCenterView | null;
  readonly activeRegionLabel: string;
  readonly layerMode: MapLayerMode;
  readonly listingsCount: number;
  readonly communitiesCount: number;
  readonly fallbackVisible: boolean;
  readonly activeBaseMapShortName: string;
  readonly effectiveBaseMapId: BaseMapId;
  readonly prefs: MapLayerPrefs;
  readonly onToggleAutoSync: () => void;
  readonly onToggleMapBoundsOnly: () => void;
  readonly onManualScan: () => void;
  readonly onLayerModeChange: (mode: MapLayerMode) => void;
  readonly onSelectBaseMap: (id: BaseMapId) => void;
  readonly onToggleOverlay: (id: OverlayId) => void;
  readonly onChangeOpacity: (opacity: number) => void;
  readonly onRetryBaseMap: () => void;
  readonly onDismissFallback: () => void;
}

export function MapControlsOverlay({
  autoSyncMap,
  mapBoundsOnly,
  pendingView,
  activeRegionLabel,
  layerMode,
  listingsCount,
  communitiesCount,
  fallbackVisible,
  activeBaseMapShortName,
  effectiveBaseMapId,
  prefs,
  onToggleAutoSync,
  onToggleMapBoundsOnly,
  onManualScan,
  onLayerModeChange,
  onSelectBaseMap,
  onToggleOverlay,
  onChangeOpacity,
  onRetryBaseMap,
  onDismissFallback,
}: MapControlsOverlayProps) {
  return (
    <>
      <div className="absolute top-3 left-14 z-[420] flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          aria-pressed={autoSyncMap}
          onClick={onToggleAutoSync}
          title={
            autoSyncMap
              ? '移動或縮放地圖後自動切換區域並重掃（點擊暫停）'
              : '已暫停隨地圖移動更新（點擊恢復自動更新）'
          }
          className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold shadow-md backdrop-blur-xs transition ${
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

        <button
          type="button"
          aria-pressed={mapBoundsOnly}
          onClick={onToggleMapBoundsOnly}
          title="開啟後左側列表僅顯示目前地圖畫面內的標記（提醒：部分平台為行政區約略定位，拉近時可能被濾除）"
          className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold shadow-md backdrop-blur-xs transition ${
            mapBoundsOnly
              ? 'border-indigo-500 bg-indigo-600 text-white hover:bg-indigo-700'
              : 'border-slate-200 bg-white/95 text-slate-700 hover:border-indigo-300 hover:text-indigo-700'
          }`}
        >
          <ScanSearch className="h-3.5 w-3.5" />
          <span>只看畫面內</span>
        </button>

        <span className="hidden rounded-xl border border-slate-200 bg-white/90 px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-sm xl:inline-flex">
          {activeRegionLabel}
        </span>
      </div>

      {!autoSyncMap && pendingView && (
        <div className="pointer-events-none absolute bottom-14 left-1/2 z-[400] -translate-x-1/2">
          <button
            type="button"
            onClick={onManualScan}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-lg transition hover:bg-indigo-600"
          >
            <Radar className="h-3.5 w-3.5" />
            掃描目前地圖所在區域
          </button>
        </div>
      )}

      {fallbackVisible && (
        <div className="absolute top-14 left-1/2 z-[400] flex -translate-x-1/2 items-center gap-2 rounded-xl border border-amber-300 bg-amber-50/95 px-3 py-1.5 text-xs text-amber-900 shadow-md">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>國土測繪中心圖磚暫時無法載入，已自動切換為 OpenStreetMap 免費備援底圖。</span>
          <button
            type="button"
            onClick={onRetryBaseMap}
            className="inline-flex items-center gap-1 rounded-md bg-amber-200/70 px-2 py-0.5 font-semibold text-amber-950 hover:bg-amber-200"
          >
            <RotateCcw className="h-3 w-3" />
            重試
          </button>
          <button
            type="button"
            aria-label="關閉備援提示"
            onClick={onDismissFallback}
            className="rounded p-0.5 text-amber-700 hover:bg-amber-200/60"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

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
            待售 ({listingsCount})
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
            社區 ({communitiesCount})
          </button>
        </div>

        <MapLayerControl
          prefs={prefs}
          effectiveBaseMapId={effectiveBaseMapId}
          onSelectBaseMap={onSelectBaseMap}
          onToggleOverlay={onToggleOverlay}
          onChangeOpacity={onChangeOpacity}
        />
      </div>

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
          底圖：{activeBaseMapShortName}
        </span>
      </div>
    </>
  );
}
