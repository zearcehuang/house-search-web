import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_MAP_LAYER_PREFS,
  FREE_BASE_MAPS,
  FREE_OVERLAY_LAYERS,
  type BaseMapId,
  type MapLayerPrefs,
  type OverlayId,
} from '../config/mapTiles';

const STORAGE_KEY = 'house-search:map-layer-prefs:v1';

const VALID_BASE_IDS = new Set<string>(FREE_BASE_MAPS.map((m) => m.id));
const VALID_OVERLAY_IDS = new Set<string>(FREE_OVERLAY_LAYERS.map((o) => o.id));

function loadMapPrefs(): MapLayerPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_MAP_LAYER_PREFS;
    const parsed = JSON.parse(raw) as Partial<MapLayerPrefs>;

    const baseMapId: BaseMapId =
      typeof parsed.baseMapId === 'string' && VALID_BASE_IDS.has(parsed.baseMapId)
        ? (parsed.baseMapId as BaseMapId)
        : DEFAULT_MAP_LAYER_PREFS.baseMapId;

    const enabledOverlays: OverlayId[] = Array.isArray(parsed.enabledOverlays)
      ? parsed.enabledOverlays.filter(
          (id): id is OverlayId => typeof id === 'string' && VALID_OVERLAY_IDS.has(id)
        )
      : [];

    const overlayOpacity =
      typeof parsed.overlayOpacity === 'number' &&
      parsed.overlayOpacity >= 0.2 &&
      parsed.overlayOpacity <= 0.9
        ? parsed.overlayOpacity
        : DEFAULT_MAP_LAYER_PREFS.overlayOpacity;

    return { baseMapId, enabledOverlays, overlayOpacity };
  } catch {
    return DEFAULT_MAP_LAYER_PREFS;
  }
}

export function useMapLayerPrefs() {
  const [prefs, setPrefs] = useState<MapLayerPrefs>(() => loadMapPrefs());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [prefs]);

  const setBaseMapId = useCallback((baseMapId: BaseMapId) => {
    setPrefs((prev) => ({ ...prev, baseMapId }));
  }, []);

  const toggleOverlay = useCallback((overlayId: OverlayId) => {
    setPrefs((prev) => {
      const exists = prev.enabledOverlays.includes(overlayId);
      const next = exists
        ? prev.enabledOverlays.filter((id) => id !== overlayId)
        : [...prev.enabledOverlays, overlayId];
      return { ...prev, enabledOverlays: next };
    });
  }, []);

  const setOverlayOpacity = useCallback((opacity: number) => {
    const clamped = Math.min(0.9, Math.max(0.2, Number(opacity.toFixed(2))));
    setPrefs((prev) => ({ ...prev, overlayOpacity: clamped }));
  }, []);

  return {
    prefs,
    setBaseMapId,
    toggleOverlay,
    setOverlayOpacity,
  };
}
