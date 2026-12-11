import type { BuilderMatchDto } from './dto.js';

export type PortalId =
  | '591'
  | 'housefun'
  | 'houseprice'
  | 'hbhousing'
  | 'rakuya'
  | 'sinyi'
  | 'yungching'
  | 'etwarm';

export type PortalFetchState = 'live' | 'blocked' | 'csr-only' | 'error' | 'mock';

export type CoordinateQuality = 'exact' | 'district';

export type ParkingStatus = 'yes' | 'no' | 'unknown';

export interface PortalMetaDto {
  readonly id: PortalId;
  readonly name: string;
  readonly shortName: string;
  readonly domain: string;
  readonly supportsLiveSsr: boolean;
  readonly pageSize?: number;
}

export interface PortalStatusDto {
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

export interface PortalOfferDto {
  readonly portalId: PortalId;
  readonly portalName: string;
  readonly url: string;
  readonly price: number;
  readonly unitPrice: number | null;
  readonly updatedText: string;
}

export interface PortalListingRaw {
  readonly portalId: PortalId;
  readonly portalName: string;
  readonly externalId: string;
  readonly title: string;
  readonly url: string;
  readonly communityName: string;
  readonly builderName: string | null;
  readonly city: string;
  readonly district: string;
  readonly address: string;
  readonly totalPrice: number;
  readonly unitPrice: number | null;
  readonly totalPing: number;
  readonly rooms: number | null;
  readonly livingRooms: number | null;
  readonly bathrooms: number | null;
  readonly floor: number | null;
  readonly totalFloor: number | null;
  readonly houseAge: number | null;
  readonly buildingCategory: number;
  readonly categoryLabel: string;
  readonly hasParking: boolean;
  readonly parkingStatus: ParkingStatus;
  readonly latitude: number;
  readonly longitude: number;
  readonly coordinateQuality: CoordinateQuality;
  readonly coverImage: string;
  readonly updatedText: string;
  readonly tags: readonly string[];
}

export interface AggregatedPortalListingDto {
  readonly id: string;
  readonly dedupeKey: string;
  readonly normalizedAddress: string;
  readonly title: string;
  readonly communityName: string;
  readonly builderName: string | null;
  readonly builderMatch: BuilderMatchDto | null;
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
  readonly offers: readonly PortalOfferDto[];
  readonly portalCount: number;
  readonly isNew: boolean;
  readonly isPriceDropped: boolean;
  readonly priceDropAmount: number;
  readonly firstSeenAt: string;
  readonly lastSeenAt: string;
}

export interface PortalScanResponseDto {
  readonly items: readonly AggregatedPortalListingDto[];
  readonly total: number;
  readonly newCount: number;
  readonly priceDropCount: number;
  readonly multiPortalCount: number;
  readonly portalStatuses: readonly PortalStatusDto[];
  readonly scannedAt: string;
  readonly cached: boolean;
  readonly dataSource: 'auto' | 'live' | 'mock' | 'mixed';
  readonly maxPages?: number;
  readonly hasMorePages?: boolean;
  readonly completedTasks?: number;
  readonly totalTasks?: number;
}
