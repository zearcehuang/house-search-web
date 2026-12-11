import type { Listing, SearchFilters } from '../types/housing';
import type { AggregatedPortalListing, PortalMeta, PortalScanResponse } from '../types/portal';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

async function portalGet<T>(
  path: string,
  params?: URLSearchParams,
  signal?: AbortSignal
): Promise<T> {
  const query = params && params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${API_BASE}${path}${query}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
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

/**
 * Builds query params for upstream-relevant scan criteria.
 * Client-only filters (keyword, buildingTypes, builders, ping, age, subarea, quick toggles)
 * run locally in 0ms on the returned superset.
 */
export function buildUpstreamScanParams(
  filters: SearchFilters,
  maxPages = 3,
  forceRefresh = false
): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.portals.length > 0) params.set('portals', filters.portals.join(','));
  params.set('cityCode', filters.cityCode);
  if (filters.postCode) params.set('postCode', filters.postCode);
  if (filters.rooms.length > 0) params.set('rooms', filters.rooms.join(','));
  params.set('hasParking', String(filters.hasParking));
  params.set('excludeNonResidential', String(filters.excludeNonResidential));
  if (filters.minPrice !== undefined) params.set('minPrice', String(filters.minPrice));
  if (filters.maxPrice !== undefined) params.set('maxPrice', String(filters.maxPrice));
  params.set('sortBy', 'newest');
  params.set('source', filters.source);
  params.set('maxPages', String(maxPages));
  if (forceRefresh) params.set('forceRefresh', 'true');
  return params;
}

export function scanPortals(
  filters: SearchFilters,
  forceRefresh = false,
  maxPages = 3,
  signal?: AbortSignal
): Promise<PortalScanResponse> {
  const params = buildUpstreamScanParams(filters, maxPages, forceRefresh);
  return portalGet<PortalScanResponse>('/portals/scan', params, signal);
}

export interface StreamScanCallbacks {
  readonly onUpdate: (snapshot: PortalScanResponse) => void;
}

/**
 * Streams progressive multi-portal scan updates via SSE over fetch(), allowing clean
 * AbortSignal cancellation and RFC 7807 ProblemDetails error reporting.
 */
export async function streamScanPortals(
  filters: SearchFilters,
  options: {
    readonly maxPages?: number;
    readonly forceRefresh?: boolean;
    readonly signal?: AbortSignal;
    readonly onUpdate: (snapshot: PortalScanResponse) => void;
  }
): Promise<PortalScanResponse> {
  const maxPages = options.maxPages ?? 3;
  const params = buildUpstreamScanParams(filters, maxPages, options.forceRefresh ?? false);
  const url = `${API_BASE}/portals/scan/stream?${params.toString()}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'text/event-stream' },
    signal: options.signal,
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

  if (!response.body) {
    const fallback = await scanPortals(filters, options.forceRefresh, maxPages, options.signal);
    options.onUpdate(fallback);
    return fallback;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let lastSnapshot: PortalScanResponse | null = null;

  const processBlock = (rawBlock: string) => {
    const lines = rawBlock.split(/\r?\n/);
    let eventName = 'message';
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) return;
    const payloadStr = dataLines.join('\n');

    if (eventName === 'scan_error') {
      const parsed = JSON.parse(payloadStr) as { detail?: string };
      throw new Error(parsed.detail || '多平台串流掃描失敗');
    }

    if (eventName === 'update' || eventName === 'done') {
      const snapshot = JSON.parse(payloadStr) as PortalScanResponse;
      lastSnapshot = snapshot;
      options.onUpdate(snapshot);
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let sepIdx: number;
    while ((sepIdx = buffer.indexOf('\n\n')) !== -1) {
      const block = buffer.slice(0, sepIdx);
      buffer = buffer.slice(sepIdx + 2);
      if (block.trim()) {
        processBlock(block);
      }
    }
  }

  if (buffer.trim()) {
    processBlock(buffer);
  }

  if (!lastSnapshot) {
    throw new Error('掃描未回傳任何資料');
  }
  return lastSnapshot;
}

/**
 * Builds a Google Maps search URL for a listing's street address or community.
 */
export function buildGoogleMapsSearchUrl(
  listing: Pick<Listing, 'city' | 'district' | 'road' | 'communityName'>
): string {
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
