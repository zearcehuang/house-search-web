// Public API DTOs shared across routes and services.

export type BuilderTier = 'tier0' | 'tier1' | 'tier2';

export type BuilderRegionId =
  | 'taipei'
  | 'taoyuan_hsinchu'
  | 'taichung'
  | 'tainan_kaohsiung'
  | 'national';

export type DataSourceMode = 'auto' | 'live' | 'mock';

export interface BuilderTierInfoDto {
  readonly id: BuilderTier;
  readonly label: string;
  readonly description: string;
}

export interface BuilderSubsidiaryDto {
  readonly name: string;
  readonly keywords: readonly string[];
}

export interface BuilderGroupDto {
  readonly id: string;
  readonly regionId: BuilderRegionId;
  readonly tier: BuilderTier;
  readonly name: string;
  readonly stockCode?: string;
  readonly regions: readonly string[];
  readonly description: string;
  readonly parentKeywords: readonly string[];
  readonly subsidiaries: readonly BuilderSubsidiaryDto[];
}

export interface BuilderRegionCatalogDto {
  readonly id: BuilderRegionId;
  readonly label: string;
  readonly cityCodes: readonly string[];
  readonly tiers: readonly BuilderTierInfoDto[];
  readonly groups: readonly BuilderGroupDto[];
}

export interface BuilderMatchDto {
  readonly groupId: string;
  readonly regionId: BuilderRegionId;
  readonly regionLabel: string;
  readonly tier: BuilderTier;
  readonly groupName: string;
  readonly matchedEntity: string;
  readonly isSubsidiary: boolean;
  readonly matchedBy: 'builder_field' | 'community_name' | 'listing_title';
}

export interface CityGroupDto {
  readonly part: string;
  readonly cities: readonly {
    readonly name: string;
    readonly code: string;
    readonly available: boolean;
  }[];
}

export interface AreaOptionDto {
  readonly name: string;
  readonly postCode: string;
  readonly lat: number;
  readonly lng: number;
}

export interface SubareaOptionDto {
  readonly id: number;
  readonly name: string;
  readonly lat: number;
  readonly lng: number;
  readonly radiusKm?: number;
  readonly keywords?: readonly string[];
}

export interface ProblemDetails {
  readonly type: string;
  readonly title: string;
  readonly status: number;
  readonly detail: string;
  readonly instance: string;
  readonly errors?: Record<string, readonly string[]>;
}
