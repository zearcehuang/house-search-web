import { FiveNineOneAdapter } from '../adapters/portals/fiveNineOneAdapter.js';
import { HbhousingAdapter } from '../adapters/portals/hbhousingAdapter.js';
import { getMockPortalListings } from '../adapters/portals/mockPortalListings.js';
import type { IPortalAdapter, PortalFetchOutcome, PortalScanQuery } from '../adapters/portals/portalAdapter.js';
import {
  EtwarmPortalAdapter,
  RakuyaPortalAdapter,
  SinyiPortalAdapter,
  YungchingPortalAdapter,
} from '../adapters/portals/standardPortalAdapters.js';
import { env } from '../config/env.js';
import { applySpiralJitter, findDistrictRecord } from '../data/taiwanLocations.js';
import type { PortalScanParams } from '../schemas/portalSchemas.js';
import type {
  AggregatedPortalListingDto,
  CoordinateQuality,
  ParkingStatus,
  PortalId,
  PortalListingRaw,
  PortalMetaDto,
  PortalOfferDto,
  PortalScanResponseDto,
  PortalStatusDto,
} from '../types/portalDto.js';
import { ok, type Result } from '../types/result.js';
import {
  buildListingDedupeKey,
  isExcludedNonResidential,
  normalizeAddress,
} from '../utils/normalizeAddress.js';
import { satisfiesBuilderFilter } from './builderMatcher.js';
import { TtlCache } from './cacheService.js';
import { PortalTrackerStore } from './portalTrackerStore.js';

export class MultiPortalScanService {
  private readonly adapters: ReadonlyMap<PortalId, IPortalAdapter>;
  private readonly cache: TtlCache;
  private readonly tracker: PortalTrackerStore;

  constructor(
    adapters?: readonly IPortalAdapter[],
    cache = new TtlCache(200),
    tracker = new PortalTrackerStore()
  ) {
    const list: readonly IPortalAdapter[] = adapters ?? [
      new FiveNineOneAdapter(),
      new RakuyaPortalAdapter(),
      new SinyiPortalAdapter(),
      new YungchingPortalAdapter(),
      new EtwarmPortalAdapter(),
      new HbhousingAdapter(),
    ];
    this.adapters = new Map(list.map((a) => [a.meta.id, a]));
    this.cache = cache;
    this.tracker = tracker;
  }

  getCatalog(): readonly PortalMetaDto[] {
    return Array.from(this.adapters.values()).map((a) => a.meta);
  }

  async scan(params: PortalScanParams): Promise<Result<PortalScanResponseDto>> {
    const selectedAdapters = params.portals
      .map((id) => this.adapters.get(id))
      .filter((a): a is IPortalAdapter => Boolean(a));

    const expectedDistrict = params.postCode
      ? findDistrictRecord(params.cityCode, params.postCode)
      : undefined;

    const scanQuery: PortalScanQuery = {
      cityCode: params.cityCode,
      postCode: params.postCode || undefined,
      districtName: expectedDistrict?.name,
      rooms: params.rooms,
      hasParking: params.hasParking,
      minPrice: params.minPrice,
      maxPrice: params.maxPrice,
      minPing: params.minPing,
      maxPing: params.maxPing,
      maxAge: params.maxAge,
      keyword: params.keyword,
    };

    const rawCacheKey = JSON.stringify({
      portals: params.portals,
      cityCode: params.cityCode,
      postCode: params.postCode ?? '',
      rooms: params.rooms,
      hasParking: params.hasParking,
      minPrice: params.minPrice ?? '',
      maxPrice: params.maxPrice ?? '',
      source: params.source,
    });

    let cached = false;
    let outcomes: readonly PortalFetchOutcome[];
    const cachedOutcomes = params.forceRefresh
      ? undefined
      : this.cache.get<readonly PortalFetchOutcome[]>(rawCacheKey);

    if (cachedOutcomes) {
      outcomes = cachedOutcomes;
      cached = true;
    } else {
      outcomes = await Promise.all(
        selectedAdapters.map((adapter) => this.fetchPortal(adapter, scanQuery, params.source))
      );
      this.cache.set(rawCacheKey, outcomes, env.PORTAL_CACHE_TTL_SECONDS);
    }

    const portalStatuses: PortalStatusDto[] = outcomes.map((o) => ({
      id: o.id,
      name: o.name,
      status: o.status,
      fetchedCount: o.items.length,
      searchUrl: o.searchUrl,
      message: o.message,
      durationMs: o.durationMs,
    }));

    const allRaw: PortalListingRaw[] = outcomes.flatMap((o) => o.items);
    const merged = deduplicatePortalListings(allRaw);

    const trackerEvals = await this.tracker.evaluateAndRecordBatch(
      merged.map((m) => ({
        dedupeKey: m.dedupeKey,
        price: m.minPrice,
        portalIds: m.offers.map((o) => o.portalId),
      }))
    );

    const keywordLower = (params.keyword ?? '').trim().toLowerCase();
    const filtered: AggregatedPortalListingDto[] = [];

    for (const item of merged) {
      if (params.excludeNonResidential && isExcludedNonResidential(item.title, item.categoryLabel)) {
        continue;
      }
      // When parking is required, strictly exclude explicit non-parking items while keeping confirmed & unconfirmed items.
      if (params.hasParking && item.parkingStatus === 'no') {
        continue;
      }
      if (expectedDistrict && item.district && item.district !== expectedDistrict.name) {
        continue;
      }
      if (params.rooms.length > 0 && item.rooms !== null) {
        const roomOk = params.rooms.some((r) => (r >= 4 ? item.rooms! >= 4 : item.rooms === r));
        if (!roomOk) continue;
      }
      if (
        params.buildingTypes.length > 0 &&
        !params.buildingTypes.includes(item.buildingCategory)
      ) {
        continue;
      }
      if (params.minPrice !== undefined && item.minPrice < params.minPrice) continue;
      if (params.maxPrice !== undefined && item.minPrice > params.maxPrice) continue;
      if (params.minPing !== undefined && item.totalPing > 0 && item.totalPing < params.minPing) continue;
      if (params.maxPing !== undefined && item.totalPing > 0 && item.totalPing > params.maxPing) continue;
      if (params.maxAge !== undefined && item.houseAge !== null && item.houseAge > params.maxAge) continue;

      if (keywordLower) {
        const haystack = [
          item.title,
          item.communityName,
          item.builderName ?? '',
          item.district,
          item.address,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(keywordLower)) continue;
      }

      const builderCheck = satisfiesBuilderFilter(
        {
          builderName: item.builderName,
          communityName: item.communityName,
          title: item.title,
        },
        {
          builderTiers: params.builderTiers,
          builderIds: params.builderIds,
          includeSubsidiaries: params.includeSubsidiaries,
        }
      );
      if (!builderCheck.matched) continue;

      const evalInfo = trackerEvals.get(item.dedupeKey);
      const isNew = evalInfo?.isNew ?? true;
      const isPriceDropped = evalInfo?.isPriceDropped ?? false;
      const priceDropAmount = evalInfo?.priceDropAmount ?? 0;

      const distinctPortalCount = new Set(item.offers.map((o) => o.portalId)).size;
      if (params.newOnly && !isNew) continue;
      if (params.priceDropOnly && !isPriceDropped) continue;
      if (params.multiPortalOnly && distinctPortalCount < 2) continue;

      filtered.push({
        id: item.id,
        dedupeKey: item.dedupeKey,
        normalizedAddress: item.normalizedAddress,
        title: item.title,
        communityName: item.communityName,
        builderName: item.builderName,
        builderMatch: builderCheck.builderMatch,
        city: item.city,
        district: item.district,
        address: item.address,
        totalPrice: item.minPrice,
        minPrice: item.minPrice,
        maxPrice: item.maxPrice,
        unitPrice: item.unitPrice,
        totalPing: item.totalPing,
        rooms: item.rooms,
        livingRooms: item.livingRooms,
        bathrooms: item.bathrooms,
        floor: item.floor,
        totalFloor: item.totalFloor,
        houseAge: item.houseAge,
        buildingCategory: item.buildingCategory,
        hasParking: item.hasParking,
        parkingStatus: item.parkingStatus,
        latitude: item.latitude,
        longitude: item.longitude,
        coordinateQuality: item.coordinateQuality,
        coverImage: item.coverImage,
        tags: item.tags,
        offers: item.offers,
        portalCount: distinctPortalCount,
        isNew,
        isPriceDropped,
        priceDropAmount,
        firstSeenAt: evalInfo?.firstSeenAt ?? new Date().toISOString(),
        lastSeenAt: evalInfo?.lastSeenAt ?? new Date().toISOString(),
      });
    }

    // Spread district-level markers in a golden-angle spiral so pins never overlap on the map.
    const spreadItems = applyDistrictMarkerSpread(sortAggregatedListings(filtered, params.sortBy));
    const liveSuccessCount = portalStatuses.filter((s) => s.status === 'live').length;
    const mockCount = portalStatuses.filter((s) => s.status === 'mock').length;

    return ok({
      items: spreadItems,
      total: spreadItems.length,
      newCount: spreadItems.filter((i) => i.isNew).length,
      priceDropCount: spreadItems.filter((i) => i.isPriceDropped).length,
      multiPortalCount: spreadItems.filter((i) => i.portalCount >= 2).length,
      portalStatuses,
      scannedAt: new Date().toISOString(),
      cached,
      dataSource:
        params.source === 'mock'
          ? 'mock'
          : liveSuccessCount > 0 && mockCount > 0
            ? 'mixed'
            : liveSuccessCount > 0
              ? 'live'
              : params.source,
    });
  }

  private async fetchPortal(
    adapter: IPortalAdapter,
    query: PortalScanQuery,
    mode: 'auto' | 'live' | 'mock'
  ): Promise<PortalFetchOutcome> {
    const searchUrl = adapter.buildSearchUrl(query);

    if (mode === 'mock') {
      const mockItems = getMockPortalListings(adapter.meta.id, query.cityCode, query.postCode);
      return {
        id: adapter.meta.id,
        name: adapter.meta.name,
        status: 'mock',
        items: mockItems,
        searchUrl,
        message: `離線範例模式（${mockItems.length} 筆）`,
        durationMs: 5,
      };
    }

    return adapter.fetchLive(query);
  }
}

interface MergedRawListing {
  readonly id: string;
  readonly dedupeKey: string;
  readonly normalizedAddress: string;
  readonly title: string;
  readonly communityName: string;
  readonly builderName: string | null;
  readonly city: string;
  readonly district: string;
  readonly address: string;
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
  readonly categoryLabel: string;
  readonly hasParking: boolean;
  readonly parkingStatus: ParkingStatus;
  readonly latitude: number;
  readonly longitude: number;
  readonly coordinateQuality: CoordinateQuality;
  readonly coverImage: string;
  readonly tags: readonly string[];
  readonly offers: readonly PortalOfferDto[];
}

function mergeParkingStatus(items: readonly PortalListingRaw[]): ParkingStatus {
  if (items.some((b) => b.parkingStatus === 'yes' || b.hasParking)) return 'yes';
  if (items.some((b) => b.parkingStatus === 'unknown')) return 'unknown';
  return 'no';
}

export function deduplicatePortalListings(rawItems: readonly PortalListingRaw[]): MergedRawListing[] {
  const groups = new Map<string, PortalListingRaw[]>();

  for (const item of rawItems) {
    const key = buildListingDedupeKey({
      city: item.city,
      district: item.district,
      address: item.address,
      communityName: item.communityName,
      totalPing: item.totalPing,
      floor: item.floor,
      rooms: item.rooms,
    });
    const list = groups.get(key) ?? [];
    list.push(item);
    groups.set(key, list);
  }

  const merged: MergedRawListing[] = [];
  for (const [dedupeKey, bucket] of groups.entries()) {
    const sortedBucket = [...bucket].sort((a, b) => {
      const score = (x: PortalListingRaw) =>
        (x.coordinateQuality === 'exact' ? 5 : 0) +
        (x.coverImage ? 4 : 0) +
        (x.communityName ? 2 : 0) +
        (x.builderName ? 2 : 0) +
        (x.totalPing > 0 ? 1 : 0);
      return score(b) - score(a);
    });
    const primary = sortedBucket[0];

    const offersByPortal = new Map<string, PortalOfferDto>();
    for (const entry of bucket) {
      const offerKey = `${entry.portalId}:${entry.url}`;
      if (!offersByPortal.has(offerKey)) {
        offersByPortal.set(offerKey, {
          portalId: entry.portalId,
          portalName: entry.portalName,
          url: entry.url,
          price: entry.totalPrice,
          unitPrice: entry.unitPrice,
          updatedText: entry.updatedText,
        });
      }
    }

    const offers = Array.from(offersByPortal.values()).sort((a, b) => a.price - b.price);
    const prices = offers.map((o) => o.price).filter((p) => p > 0);
    const minPrice = prices.length > 0 ? Math.min(...prices) : primary.totalPrice;
    const maxPrice = prices.length > 0 ? Math.max(...prices) : primary.totalPrice;
    const allTags = Array.from(new Set(bucket.flatMap((b) => b.tags))).slice(0, 6);
    const parkingStatus = mergeParkingStatus(bucket);

    merged.push({
      id: primary.externalId,
      dedupeKey,
      normalizedAddress: normalizeAddress(`${primary.city}${primary.district}${primary.address}`),
      title: primary.title,
      communityName: primary.communityName || bucket.find((b) => b.communityName)?.communityName || '',
      builderName: primary.builderName ?? bucket.find((b) => b.builderName)?.builderName ?? null,
      city: primary.city,
      district: primary.district,
      address: primary.address,
      minPrice,
      maxPrice,
      unitPrice: primary.unitPrice ?? bucket.find((b) => b.unitPrice !== null)?.unitPrice ?? null,
      totalPing: primary.totalPing || bucket.find((b) => b.totalPing > 0)?.totalPing || 0,
      rooms: primary.rooms ?? bucket.find((b) => b.rooms !== null)?.rooms ?? null,
      livingRooms: primary.livingRooms ?? bucket.find((b) => b.livingRooms !== null)?.livingRooms ?? null,
      bathrooms: primary.bathrooms ?? bucket.find((b) => b.bathrooms !== null)?.bathrooms ?? null,
      floor: primary.floor ?? bucket.find((b) => b.floor !== null)?.floor ?? null,
      totalFloor: primary.totalFloor ?? bucket.find((b) => b.totalFloor !== null)?.totalFloor ?? null,
      houseAge: primary.houseAge ?? bucket.find((b) => b.houseAge !== null)?.houseAge ?? null,
      buildingCategory: primary.buildingCategory,
      categoryLabel: primary.categoryLabel,
      hasParking: parkingStatus === 'yes',
      parkingStatus,
      latitude: primary.latitude,
      longitude: primary.longitude,
      coordinateQuality: primary.coordinateQuality,
      coverImage: primary.coverImage || bucket.find((b) => b.coverImage)?.coverImage || '',
      tags: allTags,
      offers,
    });
  }

  return merged;
}

function applyDistrictMarkerSpread(
  items: readonly AggregatedPortalListingDto[]
): AggregatedPortalListingDto[] {
  const slotCounters = new Map<string, number>();

  return items.map((item) => {
    if (item.coordinateQuality !== 'district') return item;
    const bucketKey = `${item.latitude.toFixed(4)},${item.longitude.toFixed(4)}`;
    const slot = slotCounters.get(bucketKey) ?? 0;
    slotCounters.set(bucketKey, slot + 1);
    if (slot === 0) return item;

    const shifted = applySpiralJitter(item.latitude, item.longitude, slot);
    return {
      ...item,
      latitude: shifted.lat,
      longitude: shifted.lng,
    };
  });
}

function sortAggregatedListings(
  items: readonly AggregatedPortalListingDto[],
  sortBy: PortalScanParams['sortBy']
): AggregatedPortalListingDto[] {
  const copy = [...items];
  switch (sortBy) {
    case 'price_asc':
      return copy.sort((a, b) => a.minPrice - b.minPrice);
    case 'price_desc':
      return copy.sort((a, b) => b.minPrice - a.minPrice);
    case 'unit_price_asc':
      return copy.sort(
        (a, b) => (a.unitPrice ?? Number.MAX_SAFE_INTEGER) - (b.unitPrice ?? Number.MAX_SAFE_INTEGER)
      );
    case 'portal_count':
      return copy.sort((a, b) => b.portalCount - a.portalCount || a.minPrice - b.minPrice);
    case 'newest':
    default:
      return copy.sort((a, b) => {
        if (a.isNew !== b.isNew) return a.isNew ? -1 : 1;
        if (a.isPriceDropped !== b.isPriceDropped) return a.isPriceDropped ? -1 : 1;
        return Date.parse(b.firstSeenAt) - Date.parse(a.firstSeenAt);
      });
  }
}
