import type { MapBounds, SearchFilters, SubareaOption } from '../types/housing';
import type { AggregatedPortalListing } from '../types/portal';

function approxDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * 111.0;
  const dLng = (lng2 - lng1) * 111.0 * Math.cos(((lat1 + lat2) / 2) * rad);
  return Math.sqrt(dLat * dLat + dLng * dLng);
}

export function matchesSubareaClient(
  item: AggregatedPortalListing,
  subarea: SubareaOption
): boolean {
  if (
    item.coordinateQuality === 'exact' &&
    approxDistanceKm(item.latitude, item.longitude, subarea.lat, subarea.lng) <=
      (subarea.radiusKm ?? 2.0)
  ) {
    return true;
  }

  const keywords = subarea.keywords ?? [];
  if (keywords.length === 0) return true;

  const haystack = [item.title, item.address, item.communityName, ...item.tags]
    .join(' ')
    .toLowerCase();
  return keywords.some((kw) => haystack.includes(kw.toLowerCase()));
}

export function isWithinMapBounds(item: AggregatedPortalListing, bounds: MapBounds): boolean {
  return (
    item.latitude >= bounds.south &&
    item.latitude <= bounds.north &&
    item.longitude >= bounds.west &&
    item.longitude <= bounds.east
  );
}

export interface ClientFilterResult {
  readonly items: readonly AggregatedPortalListing[];
  readonly preToggleCount: number;
  readonly newCount: number;
  readonly priceDropCount: number;
  readonly multiPortalCount: number;
}

/**
 * Applies instant 0ms client-side filters (keyword, building type, builder tier/id,
 * ping, house age, subarea, map bounds, quick toggles) and sorting.
 */
export function filterAndSortPortalItems(
  rawItems: readonly AggregatedPortalListing[],
  filters: SearchFilters,
  options: {
    readonly activeSubarea?: SubareaOption;
    readonly mapBoundsOnly?: boolean;
    readonly mapBounds?: MapBounds | null;
  } = {}
): ClientFilterResult {
  const keywordLower = filters.keyword.trim().toLowerCase();
  const hasBuilderFilter = filters.builderTiers.length > 0 || filters.builderIds.length > 0;

  const baseFiltered = rawItems.filter((item) => {
    if (
      filters.buildingTypes.length > 0 &&
      !filters.buildingTypes.includes(item.buildingCategory)
    ) {
      return false;
    }

    if (filters.minPing !== undefined && item.totalPing > 0 && item.totalPing < filters.minPing) {
      return false;
    }
    if (filters.maxPing !== undefined && item.totalPing > 0 && item.totalPing > filters.maxPing) {
      return false;
    }
    if (filters.maxAge !== undefined && item.houseAge !== null && item.houseAge > filters.maxAge) {
      return false;
    }

    if (options.activeSubarea && !matchesSubareaClient(item, options.activeSubarea)) {
      return false;
    }

    if (options.mapBoundsOnly && options.mapBounds && !isWithinMapBounds(item, options.mapBounds)) {
      return false;
    }

    if (keywordLower) {
      const haystack = [
        item.title,
        item.communityName,
        item.builderName ?? '',
        item.district,
        item.address,
        ...item.tags,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(keywordLower)) return false;
    }

    if (hasBuilderFilter) {
      const match = item.builderMatch;
      if (!match) return false;
      if (!filters.includeSubsidiaries && match.isSubsidiary) return false;

      const tierOk = filters.builderTiers.length > 0 && filters.builderTiers.includes(match.tier);
      const idOk = filters.builderIds.length > 0 && filters.builderIds.includes(match.groupId);
      if (filters.builderIds.length > 0 && filters.builderTiers.length > 0) {
        if (!tierOk && !idOk) return false;
      } else if (filters.builderIds.length > 0) {
        if (!idOk) return false;
      } else if (!tierOk) {
        return false;
      }
    }

    return true;
  });

  const newCount = baseFiltered.filter((i) => i.isNew).length;
  const priceDropCount = baseFiltered.filter((i) => i.isPriceDropped).length;
  const multiPortalCount = baseFiltered.filter((i) => i.portalCount >= 2).length;

  const toggled = baseFiltered.filter((item) => {
    if (filters.newOnly && !item.isNew) return false;
    if (filters.priceDropOnly && !item.isPriceDropped) return false;
    if (filters.multiPortalOnly && item.portalCount < 2) return false;
    return true;
  });

  return {
    items: sortPortalItems(toggled, filters.sortBy),
    preToggleCount: baseFiltered.length,
    newCount,
    priceDropCount,
    multiPortalCount,
  };
}

export function sortPortalItems(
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
      return list.sort(
        (a, b) => (a.unitPrice ?? Number.MAX_SAFE_INTEGER) - (b.unitPrice ?? Number.MAX_SAFE_INTEGER)
      );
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
