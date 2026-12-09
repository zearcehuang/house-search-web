import { useCallback, useEffect, useState } from 'react';
import type { FavoritePreset, SearchFilters } from '../types/housing';

const STORAGE_KEY = 'house-search:favorite-presets:v3';

// Built-in default presets: Xinzhuang Urban Subarea & Taichung All Districts.
// Parking is enabled by default; brand builders are intentionally unrestricted unless chosen by user.
export const DEFAULT_FAVORITE_PRESETS: readonly FavoritePreset[] = [
  {
    id: 'preset-xinzhuang-urban',
    label: '新莊市區生活圈（2-3房・含車位）',
    isDefault: true,
    filters: {
      cityCode: 'F',
      postCode: '242',
      sid: '11051',
      rooms: [2, 3],
      builderTiers: [],
      builderIds: [],
      includeSubsidiaries: true,
      hasParking: true,
      keyword: '',
    },
    mapCenter: [25.0438, 121.4514],
    mapZoom: 14,
  },
  {
    id: 'preset-taichung-all',
    label: '台中全區（2-3房・含車位）',
    isDefault: true,
    filters: {
      cityCode: 'B',
      postCode: '',
      sid: '',
      rooms: [2, 3],
      builderTiers: [],
      builderIds: [],
      includeSubsidiaries: true,
      hasParking: true,
      keyword: '',
    },
    mapCenter: [24.1618, 120.665],
    mapZoom: 12,
  },
];

function loadPresets(): FavoritePreset[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...DEFAULT_FAVORITE_PRESETS];
    const parsed = JSON.parse(raw) as FavoritePreset[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [...DEFAULT_FAVORITE_PRESETS];
    }
    return parsed;
  } catch {
    return [...DEFAULT_FAVORITE_PRESETS];
  }
}

export function useFavoritePresets() {
  const [presets, setPresets] = useState<FavoritePreset[]>(() => loadPresets());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
    } catch {
      // Ignore storage quota errors
    }
  }, [presets]);

  const addPreset = useCallback(
    (label: string, currentFilters: SearchFilters, mapCenter: readonly [number, number], mapZoom: number) => {
      const trimmed = label.trim();
      if (!trimmed) return;
      const next: FavoritePreset = {
        id: `preset-custom-${Date.now()}`,
        label: trimmed,
        isDefault: false,
        filters: {
          cityCode: currentFilters.cityCode,
          postCode: currentFilters.postCode,
          sid: currentFilters.sid,
          rooms: [...currentFilters.rooms],
          buildingTypes: [...currentFilters.buildingTypes],
          builderTiers: [...currentFilters.builderTiers],
          builderIds: [...currentFilters.builderIds],
          includeSubsidiaries: currentFilters.includeSubsidiaries,
          minPrice: currentFilters.minPrice,
          maxPrice: currentFilters.maxPrice,
          minPing: currentFilters.minPing,
          maxPing: currentFilters.maxPing,
          maxAge: currentFilters.maxAge,
          hasParking: currentFilters.hasParking,
          keyword: currentFilters.keyword,
        },
        mapCenter,
        mapZoom,
      };
      setPresets((prev) => [...prev, next]);
    },
    []
  );

  const removePreset = useCallback((id: string) => {
    setPresets((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const resetDefaults = useCallback(() => {
    setPresets([...DEFAULT_FAVORITE_PRESETS]);
  }, []);

  return { presets, addPreset, removePreset, resetDefaults };
}

export function isPresetMatchingFilters(preset: FavoritePreset, filters: SearchFilters): boolean {
  const pf = preset.filters;
  if (pf.cityCode !== undefined && pf.cityCode !== filters.cityCode) return false;
  if (pf.postCode !== undefined && pf.postCode !== filters.postCode) return false;
  if (pf.sid !== undefined && pf.sid !== filters.sid) return false;
  if (pf.hasParking !== undefined && pf.hasParking !== filters.hasParking) return false;

  const sameNumberList = (a: readonly number[] | undefined, b: readonly number[]) => {
    if (!a) return true;
    if (a.length !== b.length) return false;
    return a.every((val, i) => val === b[i]);
  };

  const sameStringList = (a: readonly string[] | undefined, b: readonly string[]) => {
    if (!a) return true;
    if (a.length !== b.length) return false;
    return a.every((val, i) => val === b[i]);
  };

  if (!sameNumberList(pf.rooms, filters.rooms)) return false;
  if (!sameStringList(pf.builderTiers, filters.builderTiers)) return false;
  if (!sameStringList(pf.builderIds, filters.builderIds)) return false;

  return true;
}
