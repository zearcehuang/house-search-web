import { useCallback, useEffect, useState } from 'react';
import type { BuilderTier, DataSourceMode, SearchFilters } from '../types/housing';
import { ALL_PORTAL_IDS, type PortalId, type PortalSortOption } from '../types/portal';

const VALID_PORTAL_SET = new Set<string>(ALL_PORTAL_IDS);
const VALID_SORTS: readonly PortalSortOption[] = [
  'newest',
  'price_asc',
  'price_desc',
  'unit_price_asc',
  'portal_count',
];

export const DEFAULT_FILTERS: SearchFilters = {
  cityCode: 'F',
  postCode: '242',
  sid: '11051',
  rooms: [2, 3],
  buildingTypes: [],
  builderTiers: [],
  builderIds: [],
  includeSubsidiaries: true,
  minPrice: undefined,
  maxPrice: undefined,
  minPing: undefined,
  maxPing: undefined,
  maxAge: undefined,
  // Parking is enabled by default; users explicitly toggle it off when not needed.
  hasParking: true,
  keyword: '',
  portals: [...ALL_PORTAL_IDS],
  excludeNonResidential: true,
  newOnly: false,
  priceDropOnly: false,
  multiPortalOnly: false,
  sortBy: 'newest',
  source: 'auto',
};

function parseCsvNumbers(raw: string | null): number[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n >= 0);
}

function parseCsvTiers(raw: string | null): BuilderTier[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter((s): s is BuilderTier => s === 'tier0' || s === 'tier1' || s === 'tier2');
}

function parseCsvPortals(raw: string | null): PortalId[] {
  if (!raw) return [...ALL_PORTAL_IDS];
  const parsed = raw
    .split(',')
    .map((s) => s.trim())
    .filter((s): s is PortalId => VALID_PORTAL_SET.has(s));
  return parsed.length > 0 ? parsed : [...ALL_PORTAL_IDS];
}

function parseOptionalNumber(raw: string | null): number | undefined {
  if (!raw) return undefined;
  const num = Number(raw);
  return Number.isFinite(num) && num >= 0 ? num : undefined;
}

function readFiltersFromUrl(): SearchFilters {
  const params = new URLSearchParams(window.location.search);
  if (Array.from(params.keys()).length === 0) {
    return DEFAULT_FILTERS;
  }

  const sortRaw = params.get('sortBy');
  const sortBy: PortalSortOption = VALID_SORTS.includes(sortRaw as PortalSortOption)
    ? (sortRaw as PortalSortOption)
    : 'newest';

  const sourceRaw = params.get('source');
  const source: DataSourceMode =
    sourceRaw === 'live' || sourceRaw === 'mock' ? sourceRaw : 'auto';

  return {
    cityCode: params.get('city') || 'F',
    postCode: params.get('area') ?? '',
    sid: params.get('sid') ?? '',
    rooms: parseCsvNumbers(params.get('room')),
    buildingTypes: parseCsvNumbers(params.get('buildingTypes')),
    builderTiers: parseCsvTiers(params.get('builderTiers')),
    builderIds: (params.get('builderIds') ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    includeSubsidiaries: params.get('includeSubsidiaries') !== 'false',
    minPrice: parseOptionalNumber(params.get('minPrice')),
    maxPrice: parseOptionalNumber(params.get('maxPrice')),
    minPing: parseOptionalNumber(params.get('minPing')),
    maxPing: parseOptionalNumber(params.get('maxPing')),
    maxAge: parseOptionalNumber(params.get('maxAge')),
    // Parking defaults to true unless explicitly turned off via hasParking=false.
    hasParking: params.get('hasParking') !== 'false',
    keyword: params.get('keyword') ?? '',
    portals: parseCsvPortals(params.get('portals')),
    excludeNonResidential: params.get('excludeNonResidential') !== 'false',
    newOnly: params.get('newOnly') === 'true',
    priceDropOnly: params.get('priceDropOnly') === 'true',
    multiPortalOnly: params.get('multiPortalOnly') === 'true',
    sortBy,
    source,
  };
}

function writeFiltersToUrl(filters: SearchFilters): void {
  const params = new URLSearchParams();
  params.set('city', filters.cityCode);
  if (filters.postCode) params.set('area', filters.postCode);
  if (filters.sid) params.set('sid', filters.sid);
  if (filters.rooms.length > 0) params.set('room', filters.rooms.join(','));
  if (filters.buildingTypes.length > 0) params.set('buildingTypes', filters.buildingTypes.join(','));
  if (filters.builderTiers.length > 0) params.set('builderTiers', filters.builderTiers.join(','));
  if (filters.builderIds.length > 0) params.set('builderIds', filters.builderIds.join(','));
  if (!filters.includeSubsidiaries) params.set('includeSubsidiaries', 'false');
  if (filters.minPrice !== undefined) params.set('minPrice', String(filters.minPrice));
  if (filters.maxPrice !== undefined) params.set('maxPrice', String(filters.maxPrice));
  if (filters.minPing !== undefined) params.set('minPing', String(filters.minPing));
  if (filters.maxPing !== undefined) params.set('maxPing', String(filters.maxPing));
  if (filters.maxAge !== undefined) params.set('maxAge', String(filters.maxAge));
  // Only serialize hasParking when explicitly turned off since true is the default.
  if (!filters.hasParking) params.set('hasParking', 'false');
  if (filters.keyword.trim()) params.set('keyword', filters.keyword.trim());
  if (filters.portals.length > 0 && filters.portals.length < ALL_PORTAL_IDS.length) {
    params.set('portals', filters.portals.join(','));
  }
  if (!filters.excludeNonResidential) params.set('excludeNonResidential', 'false');
  if (filters.newOnly) params.set('newOnly', 'true');
  if (filters.priceDropOnly) params.set('priceDropOnly', 'true');
  if (filters.multiPortalOnly) params.set('multiPortalOnly', 'true');
  if (filters.sortBy !== 'newest') params.set('sortBy', filters.sortBy);
  if (filters.source !== 'auto') params.set('source', filters.source);

  const nextUrl = `${window.location.pathname}?${params.toString()}`;
  window.history.replaceState(null, '', nextUrl);
}

export function useSearchFilters() {
  const [filters, setFiltersState] = useState<SearchFilters>(() => readFiltersFromUrl());

  useEffect(() => {
    writeFiltersToUrl(filters);
  }, [filters]);

  const updateFilters = useCallback((patch: Partial<SearchFilters>) => {
    setFiltersState((prev) => ({
      ...prev,
      ...patch,
    }));
  }, []);

  const replaceFilters = useCallback((next: SearchFilters) => {
    setFiltersState(next);
  }, []);

  return { filters, updateFilters, replaceFilters };
}
