import { Check, Layers, X } from 'lucide-react';
import { useState } from 'react';
import {
  FREE_BASE_MAPS,
  FREE_OVERLAY_LAYERS,
  type BaseMapId,
  type MapLayerPrefs,
  type OverlayId,
} from '../config/mapTiles';

interface MapLayerControlProps {
  readonly prefs: MapLayerPrefs;
  readonly effectiveBaseMapId: BaseMapId;
  readonly onSelectBaseMap: (id: BaseMapId) => void;
  readonly onToggleOverlay: (id: OverlayId) => void;
  readonly onChangeOpacity: (opacity: number) => void;
}

export function MapLayerControl({
  prefs,
  effectiveBaseMapId,
  onSelectBaseMap,
  onToggleOverlay,
  onChangeOpacity,
}: MapLayerControlProps) {
  const [open, setOpen] = useState(false);

  const activeOverlayCount = prefs.enabledOverlays.length;

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="地圖圖層設定"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold shadow-md backdrop-blur-xs transition ${
          open || activeOverlayCount > 0
            ? 'border-indigo-500 bg-indigo-600 text-white'
            : 'border-slate-200 bg-white/95 text-slate-700 hover:border-indigo-300 hover:text-indigo-700'
        }`}
      >
        <Layers className="h-3.5 w-3.5" />
        <span>圖層</span>
        {activeOverlayCount > 0 && (
          <span className="rounded-full bg-white/25 px-1.5 text-[10px] leading-tight font-bold">
            +{activeOverlayCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute top-full right-0 z-[450] mt-2 max-h-[calc(100vh-260px)] w-72 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl">
          <div className="mb-2.5 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold text-slate-900">免費地圖圖資與疊加圖層</h3>
              <p className="text-[11px] text-slate-500">官方免費 WMTS 與開源圖磚・免 API Key</p>
            </div>
            <button
              type="button"
              aria-label="關閉圖層面板"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Base maps */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-500">免費底圖（單選）</div>
            {FREE_BASE_MAPS.map((base) => {
              const selected = effectiveBaseMapId === base.id;
              return (
                <button
                  key={base.id}
                  type="button"
                  onClick={() => onSelectBaseMap(base.id)}
                  className={`flex w-full items-start justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition ${
                    selected
                      ? 'border-indigo-500 bg-indigo-50/70'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900">{base.name}</div>
                    <div className="text-[11px] text-slate-500">{base.description}</div>
                  </div>
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                      selected
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {selected && <Check className="h-2.5 w-2.5" />}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Overlays */}
          <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
            <div className="text-[11px] font-semibold text-slate-500">買房實用疊加圖層（複選）</div>
            {FREE_OVERLAY_LAYERS.map((overlay) => {
              const checked = prefs.enabledOverlays.includes(overlay.id);
              return (
                <label
                  key={overlay.id}
                  className={`flex cursor-pointer items-start gap-2 rounded-xl border px-2.5 py-2 transition ${
                    checked
                      ? 'border-teal-500 bg-teal-50/60'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleOverlay(overlay.id)}
                    className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900">{overlay.name}</div>
                    <div className="text-[11px] text-slate-500">{overlay.description}</div>
                  </div>
                </label>
              );
            })}

            {activeOverlayCount > 0 && (
              <div className="rounded-xl bg-slate-50 px-2.5 py-2">
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-600">疊加圖層透明度</span>
                  <span className="font-bold text-slate-800">
                    {Math.round(prefs.overlayOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="疊加圖層透明度"
                  min={0.2}
                  max={0.9}
                  step={0.05}
                  value={prefs.overlayOpacity}
                  onChange={(e) => onChangeOpacity(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-teal-600"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
