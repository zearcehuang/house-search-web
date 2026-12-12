import type { PortalId, PortalSortOption } from './portal';

export type BuilderTier = 'tier0' | 'tier1' | 'tier2';

export type BuilderRegionId =
  | 'taipei'
  | 'taoyuan_hsinchu'
  | 'taichung'
  | 'tainan_kaohsiung'
  | 'national';

export type DataSourceMode = 'auto' | 'live' | 'mock';

export type MapLayerMode = 'listings' | 'communities';

export type CoordinateQuality = 'exact' | 'district';

export type ParkingStatus = 'yes' | 'no' | 'unknown';

export interface BuilderSubsidiary {
  readonly name: string;
  readonly keywords: readonly string[];
}

export interface BuilderGroup {
  readonly id: string;
  readonly regionId?: BuilderRegionId;
  readonly tier: BuilderTier;
  readonly name: string;
  readonly stockCode?: string;
  readonly regions: readonly string[];
  readonly description: string;
  readonly parentKeywords: readonly string[];
  readonly subsidiaries: readonly BuilderSubsidiary[];
}

export interface BuilderTierInfo {
  readonly id: BuilderTier;
  readonly label: string;
  readonly description: string;
}

export interface BuilderRegionCatalog {
  readonly id: BuilderRegionId;
  readonly label: string;
  readonly cityCodes: readonly string[];
  readonly tiers: readonly BuilderTierInfo[];
  readonly groups: readonly BuilderGroup[];
}

export interface BuildersCatalogResponse {
  readonly activeRegion?: BuilderRegionCatalog;
  readonly tiers: readonly BuilderTierInfo[];
  readonly groups: readonly BuilderGroup[];
  readonly regions?: readonly BuilderRegionCatalog[];
}

export interface BuilderMatch {
  readonly groupId: string;
  readonly regionId?: BuilderRegionId;
  readonly regionLabel?: string;
  readonly tier: BuilderTier;
  readonly groupName: string;
  readonly matchedEntity: string;
  readonly isSubsidiary: boolean;
  readonly matchedBy: 'builder_field' | 'community_name' | 'listing_title';
}

export interface CityGroup {
  readonly part: string;
  readonly cities: readonly {
    readonly name: string;
    readonly code: string;
    readonly available: boolean;
  }[];
}

export interface AreaOption {
  readonly name: string;
  readonly postCode: string;
  readonly lat: number;
  readonly lng: number;
}

export interface SubareaOption {
  readonly id: number;
  readonly name: string;
  readonly lat: number;
  readonly lng: number;
  readonly radiusKm?: number;
  readonly keywords?: readonly string[];
}

export interface ResolvedLocation {
  readonly cityCode: string;
  readonly cityName: string;
  readonly postCode: string;
  readonly districtName: string;
  readonly scope: 'district' | 'city';
  readonly lat: number;
  readonly lng: number;
  readonly distanceKm: number;
}

export interface LocationListResponse<T> {
  readonly items: readonly T[];
}

export interface BrokerLink {
  readonly agencyName: string;
  readonly url: string;
  readonly addedDate: string;
}

export interface ListingTag {
  readonly category: string;
  readonly items: readonly string[];
}

export interface Listing {
  readonly id: string;
  readonly title: string;
  readonly communityId: string;
  readonly communityName: string;
  readonly builderName: string | null;
  readonly builderMatch: BuilderMatch | null;
  readonly city: string;
  readonly district: string;
  readonly postCode: string;
  readonly subareaName: string;
  readonly road: string;
  readonly totalPrice: number;
  readonly unitPrice: number | null;
  readonly unitPriceNote: string;
  readonly totalPing: number;
  readonly landPing: number | null;
  readonly rooms: number | null;
  readonly livingRooms: number | null;
  readonly bathrooms: number | null;
  readonly floor: number | null;
  readonly totalFloor: number | null;
  readonly houseAge: number | null;
  readonly buildingCategory: number;
  readonly direction: string;
  readonly hasParking: boolean;
  readonly parkingStatus?: ParkingStatus;
  readonly latitude: number;
  readonly longitude: number;
  readonly coordinateQuality: CoordinateQuality;
  readonly agencyName: string;
  readonly sourceUrl: string;
  readonly brokerLinks: readonly BrokerLink[];
  readonly coverImage: string;
  readonly images: readonly string[];
  readonly tags: readonly ListingTag[];
}

export interface CommunityMapItem {
  readonly oid: string;
  readonly name: string;
  readonly city: string;
  readonly area: string;
  readonly address: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly coordinateQuality: CoordinateQuality;
  readonly houseAge: number | null;
  readonly salesCount: number;
  readonly minPrice: number;
  readonly avgUnitPrice: number | null;
  readonly builderMatch: BuilderMatch | null;
}

export interface SearchFilters {
  readonly cityCode: string;
  readonly postCode: string;
  readonly sid: string;
  readonly rooms: readonly number[];
  readonly buildingTypes: readonly number[];
  readonly builderTiers: readonly BuilderTier[];
  readonly builderIds: readonly string[];
  readonly includeSubsidiaries: boolean;
  readonly minPrice?: number;
  readonly maxPrice?: number;
  readonly minPing?: number;
  readonly maxPing?: number;
  readonly maxAge?: number;
  readonly hasParking: boolean;
  readonly keyword: string;
  readonly portals: readonly PortalId[];
  readonly excludeNonResidential: boolean;
  readonly newOnly: boolean;
  readonly priceDropOnly: boolean;
  readonly multiPortalOnly: boolean;
  readonly sortBy: PortalSortOption;
  readonly source: DataSourceMode;
}

export interface FavoritePreset {
  readonly id: string;
  readonly label: string;
  readonly isDefault: boolean;
  readonly filters: Partial<SearchFilters>;
  readonly mapCenter: readonly [number, number];
  readonly mapZoom: number;
}

export interface MapBounds {
  readonly south: number;
  readonly west: number;
  readonly north: number;
  readonly east: number;
}

export interface MapCenterView {
  readonly lat: number;
  readonly lng: number;
  readonly zoom: number;
  readonly bounds?: MapBounds;
}

export interface MapFlyTarget {
  readonly center: readonly [number, number];
  readonly zoom: number;
  readonly nonce: number;
}
