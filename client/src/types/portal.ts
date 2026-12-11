import type { BuilderMatch, CoordinateQuality, DataSourceMode, ParkingStatus } from './housing';

export type PortalId =
  | '591'
  | 'housefun'
  | 'houseprice'
  | 'hbhousing'
  | 'rakuya'
  | 'sinyi'
  | 'yungching'
  | 'etwarm';

export const LIVE_PORTAL_IDS: readonly PortalId[] = [
  '591',
  'housefun',
  'houseprice',
  'hbhousing',
];

export const DIRECT_LINK_PORTAL_IDS: readonly PortalId[] = [
  'rakuya',
  'sinyi',
  'yungching',
  'etwarm',
];

export const ALL_PORTAL_IDS: readonly PortalId[] = [
  ...LIVE_PORTAL_IDS,
  ...DIRECT_LINK_PORTAL_IDS,
];

export type PortalFetchState = 'live' | 'blocked' | 'csr-only' | 'error' | 'mock';

export type PortalSortOption =
  | 'newest'
  | 'price_asc'
  | 'price_desc'
  | 'unit_price_asc'
  | 'portal_count';

export interface PortalMeta {
  readonly id: PortalId;
  readonly name: string;
  readonly shortName: string;
  readonly domain: string;
  readonly supportsLiveSsr: boolean;
  readonly pageSize?: number;
}

export interface PortalStatus {
  readonly id: PortalId;
  readonly name: string;
  readonly status: PortalFetchState;
  readonly fetchedCount: number;
  readonly searchUrl: string;
  readonly message: string;
  readonly durationMs: number;
  readonly pagesFetched?: number;
  readonly hasMore?: boolean;
  readonly estimatedTotal?: number;
  readonly cached?: boolean;
  readonly stale?: boolean;
}

export interface PortalOffer {
  readonly portalId: PortalId;
  readonly portalName: string;
  readonly url: string;
  readonly price: number;
  readonly unitPrice: number | null;
  readonly updatedText: string;
}

export interface AggregatedPortalListing {
  readonly id: string;
  readonly dedupeKey: string;
  readonly normalizedAddress: string;
  readonly title: string;
  readonly communityName: string;
  readonly builderName: string | null;
  readonly builderMatch: BuilderMatch | null;
  readonly city: string;
  readonly district: string;
  readonly address: string;
  readonly totalPrice: number;
  readonly minPrice: number;
  readonly maxPrice: number;
  readonly unitPrice: number | null;
  readonly totalPing: number;
  readonly rooms: number | null;
  readonly livingRooms: number | null;
  readonly bathrooms: number | null;
  readonly floor: number | null;
  readonly totalFloor: number | null;
  readonly houseAge: number | null;
  readonly buildingCategory: number;
  readonly hasParking: boolean;
  readonly parkingStatus: ParkingStatus;
  readonly latitude: number;
  readonly longitude: number;
  readonly coordinateQuality: CoordinateQuality;
  readonly coverImage: string;
  readonly tags: readonly string[];
  readonly offers: readonly PortalOffer[];
  readonly portalCount: number;
  readonly isNew: boolean;
  readonly isPriceDropped: boolean;
  readonly priceDropAmount: number;
  readonly firstSeenAt: string;
  readonly lastSeenAt: string;
}

export interface PortalScanResponse {
  readonly items: readonly AggregatedPortalListing[];
  readonly total: number;
  readonly newCount: number;
  readonly priceDropCount: number;
  readonly multiPortalCount: number;
  readonly portalStatuses: readonly PortalStatus[];
  readonly scannedAt: string;
  readonly cached: boolean;
  readonly dataSource: DataSourceMode | 'mixed';
  readonly maxPages?: number;
  readonly hasMorePages?: boolean;
  readonly completedTasks?: number;
  readonly totalTasks?: number;
}
