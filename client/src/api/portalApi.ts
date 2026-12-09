import type { Listing, SearchFilters } from '../types/housing';
import type { AggregatedPortalListing, PortalMeta, PortalScanResponse } from '../types/portal';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

async function portalGet<T>(path: string, params?: URLSearchParams): Promise<T> {
  const query = params && params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${API_BASE}${path}${query}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const problem = (await response.json()) as { detail?: string; title?: string };
      detail = problem.detail || problem.title || detail;
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(detail);
  }

  return (await response.json()) as T;
}

export async function fetchPortalsCatalog(): Promise<readonly PortalMeta[]> {
  const res = await portalGet<{ portals: readonly PortalMeta[] }>('/portals');
  return res.portals;
}

export function scanPortals(
  filters: SearchFilters,
  forceRefresh = false
): Promise<PortalScanResponse> {
  const params = new URLSearchParams();
  if (filters.portals.length > 0) params.set('portals', filters.portals.join(','));
  params.set('cityCode', filters.cityCode);
  if (filters.postCode) params.set('postCode', filters.postCode);
  if (filters.rooms.length > 0) params.set('rooms', filters.rooms.join(','));
  if (filters.buildingTypes.length > 0) params.set('buildingTypes', filters.buildingTypes.join(','));
  if (filters.builderTiers.length > 0) params.set('builderTiers', filters.builderTiers.join(','));
  if (filters.builderIds.length > 0) params.set('builderIds', filters.builderIds.join(','));
  params.set('includeSubsidiaries', String(filters.includeSubsidiaries));
  params.set('hasParking', String(filters.hasParking));
  params.set('excludeNonResidential', String(filters.excludeNonResidential));
  params.set('newOnly', String(filters.newOnly));
  params.set('priceDropOnly', String(filters.priceDropOnly));
  params.set('multiPortalOnly', String(filters.multiPortalOnly));
  if (filters.minPrice !== undefined) params.set('minPrice', String(filters.minPrice));
  if (filters.maxPrice !== undefined) params.set('maxPrice', String(filters.maxPrice));
  if (filters.minPing !== undefined) params.set('minPing', String(filters.minPing));
  if (filters.maxPing !== undefined) params.set('maxPing', String(filters.maxPing));
  if (filters.maxAge !== undefined) params.set('maxAge', String(filters.maxAge));
  if (filters.keyword.trim()) params.set('keyword', filters.keyword.trim());
  params.set('sortBy', filters.sortBy);
  params.set('source', filters.source);
  if (forceRefresh) params.set('forceRefresh', 'true');

  return portalGet<PortalScanResponse>('/portals/scan', params);
}

/**
 * Builds a Google Maps search URL for a listing's street address or community.
 */
export function buildGoogleMapsSearchUrl(listing: Pick<Listing, 'city' | 'district' | 'road' | 'communityName'>): string {
  const query = [listing.city, listing.district, listing.road || listing.communityName]
    .filter(Boolean)
    .join(' ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/**
 * Converts an aggregated multi-portal listing into the standard Listing DTO
 * so it seamlessly integrates with ListingDetailDrawer, FavoritesDrawer, and CompareModal.
 */
export function toStandardListing(item: AggregatedPortalListing): Listing {
  return {
    id: item.id,
    title: item.title,
    communityId: item.communityName ? `comm:${item.city}:${item.district}:${item.communityName}` : '',
    communityName: item.communityName,
    builderName: item.builderName,
    builderMatch: item.builderMatch,
    city: item.city,
    district: item.district,
    postCode: '',
    subareaName: '',
    road: item.address,
    totalPrice: item.minPrice,
    unitPrice: item.unitPrice,
    unitPriceNote:
      item.portalCount > 1
        ? `跨 ${item.portalCount} 平台最低開價（區間 ${item.minPrice.toLocaleString('zh-TW')}～${item.maxPrice.toLocaleString('zh-TW')} 萬）`
        : '依原平台揭露資訊估算',
    totalPing: item.totalPing,
    landPing: null,
    rooms: item.rooms,
    livingRooms: item.livingRooms,
    bathrooms: item.bathrooms,
    floor: item.floor,
    totalFloor: item.totalFloor,
    houseAge: item.houseAge,
    buildingCategory: item.buildingCategory,
    direction: '',
    hasParking: item.hasParking,
    parkingStatus: item.parkingStatus,
    latitude: item.latitude,
    longitude: item.longitude,
    coordinateQuality: item.coordinateQuality,
    agencyName: item.offers.map((o) => o.portalName).join(' / '),
    sourceUrl: item.offers[0]?.url ?? '',
    brokerLinks: item.offers.map((o) => ({
      agencyName: `${o.portalName}（${o.price.toLocaleString('zh-TW')} 萬）`,
      url: o.url,
      addedDate: o.updatedText,
    })),
    coverImage: item.coverImage,
    images: item.coverImage ? [item.coverImage] : [],
    tags: item.tags.map((t) => ({ category: t, items: [] })),
  };
}
