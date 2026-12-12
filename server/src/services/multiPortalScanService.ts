import { FiveNineOneAdapter } from '../adapters/portals/fiveNineOneAdapter.js';
import { HbhousingAdapter } from '../adapters/portals/hbhousingAdapter.js';
import { HousefunAdapter } from '../adapters/portals/housefunAdapter.js';
import { HousepriceAdapter } from '../adapters/portals/housepriceAdapter.js';
import { getMockPortalListings } from '../adapters/portals/mockPortalListings.js';
import type { IPortalAdapter, PortalFetchOutcome, PortalScanQuery } from '../adapters/portals/portalAdapter.js';
import {
  EtwarmPortalAdapter,
  RakuyaPortalAdapter,
  SinyiPortalAdapter,
  YungchingPortalAdapter,
} from '../adapters/portals/standardPortalAdapters.js';
import { env } from '../config/env.js';
import {
  applySpiralJitter,
  approxDistanceKm,
  findDistrictRecord,
  findSubareaById,
} from '../data/taiwanLocations.js';
import type { PortalScanParams } from '../schemas/portalSchemas.js';
import type { SubareaOptionDto } from '../types/dto.js';
import type {
  AggregatedPortalListingDto,
  CoordinateQuality,
  ParkingStatus,
  PortalFetchState,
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

const MAX_ALLOWED_PAGES = 8;
const DEFAULT_MAX_PAGES = 3;
const STREAM_COALESCE_MS = 60;

export type PortalScanInput = Omit<PortalScanParams, 'maxPages'> & {
  readonly maxPages?: number;
};

interface CachedPageResult {
  readonly outcome: PortalFetchOutcome;
  readonly cached: boolean;
  readonly stale: boolean;
}

export class MultiPortalScanService {
  private readonly adapters: ReadonlyMap<PortalId, IPortalAdapter>;
  private readonly cache: TtlCache;
  private readonly tracker: PortalTrackerStore;

  constructor(
    adapters?: readonly IPortalAdapter[],
    cache = new TtlCache(1000),
    tracker = new PortalTrackerStore()
  ) {
    const list: readonly IPortalAdapter[] = adapters ?? [
      new FiveNineOneAdapter(),
      new HousefunAdapter(),
      new HousepriceAdapter(),
      new HbhousingAdapter(),
      new RakuyaPortalAdapter(),
      new SinyiPortalAdapter(),
      new YungchingPortalAdapter(),
      new EtwarmPortalAdapter(),
    ];
    this.adapters = new Map(list.map((a) => [a.meta.id, a]));
    this.cache = cache;
    this.tracker = tracker;
  }

  getCatalog(): readonly PortalMetaDto[] {
    return Array.from(this.adapters.values()).map((a) => a.meta);
  }

  async scan(
    input: PortalScanInput,
    signal?: AbortSignal
  ): Promise<Result<PortalScanResponseDto>> {
    return this.executeScan(input, undefined, signal);
  }

  async scanStream(
    input: PortalScanInput,
    onProgress: (snapshot: PortalScanResponseDto) => void,
    signal?: AbortSignal
  ): Promise<Result<PortalScanResponseDto>> {
    return this.executeScan(input, onProgress, signal);
  }

  private async executeScan(
    input: PortalScanInput,
    onProgress?: (snapshot: PortalScanResponseDto) => void,
    signal?: AbortSignal
  ): Promise<Result<PortalScanResponseDto>> {
    const maxPages = Math.min(
      MAX_ALLOWED_PAGES,
      Math.max(1, input.maxPages ?? DEFAULT_MAX_PAGES)
    );
    const params: PortalScanParams = { ...input, maxPages };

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

    const pageResultsByPortal = new Map<PortalId, Map<number, CachedPageResult>>();
    for (const adapter of selectedAdapters) {
      pageResultsByPortal.set(adapter.meta.id, new Map());
    }

    if (params.source === 'mock') {
      for (const adapter of selectedAdapters) {
        const mockItems = getMockPortalListings(adapter.meta.id, scanQuery.cityCode, scanQuery.postCode);
        pageResultsByPortal.get(adapter.meta.id)?.set(1, {
          outcome: {
            id: adapter.meta.id,
            name: adapter.meta.name,
            status: 'mock',
            items: mockItems,
            searchUrl: adapter.buildSearchUrl(scanQuery, 1),
            message: `離線範例模式（${mockItems.length} 筆）`,
            durationMs: 2,
            page: 1,
            hasMore: false,
          },
          cached: false,
          stale: false,
        });
      }

      const response = await this.buildScanResponse(
        selectedAdapters,
        pageResultsByPortal,
        params,
        scanQuery,
        expectedDistrict?.name,
        selectedAdapters.length,
        selectedAdapters.length
      );
      onProgress?.(response);
      return ok(response);
    }

    // Resolve direct-link (non-SSR) portals synchronously in 0ms without any HTTP overhead.
    const liveTasks: Array<{ readonly adapter: IPortalAdapter; readonly page: number }> = [];
    for (const adapter of selectedAdapters) {
      if (!adapter.meta.supportsLiveSsr) {
        const instantOutcome = await adapter.fetchLive(scanQuery);
        pageResultsByPortal.get(adapter.meta.id)?.set(1, {
          outcome: instantOutcome,
          cached: false,
          stale: false,
        });
        continue;
      }

      const pagesForPortal = adapter.fetchPage ? maxPages : 1;
      // Check if page 1 is already cached with hasMore=false so we avoid unnecessary page 2..N fetches.
      const page1Key = this.buildPageCacheKey(adapter, scanQuery, 1);
      const cachedPage1 = params.forceRefresh
        ? undefined
        : this.cache.getWithSwr<PortalFetchOutcome>(page1Key);
      const effectivePages =
        cachedPage1 && cachedPage1.value.hasMore === false ? 1 : pagesForPortal;

      for (let page = 1; page <= effectivePages; page += 1) {
        liveTasks.push({ adapter, page });
      }
    }

    const totalTasks = Math.max(1, liveTasks.length);
    let completedTasks = 0;
    let coalesceTimer: ReturnType<typeof setTimeout> | null = null;
    let pendingEmit = false;

    const emitSnapshot = async () => {
      if (!onProgress || signal?.aborted) return;
      const snapshot = await this.buildScanResponse(
        selectedAdapters,
        pageResultsByPortal,
        params,
        scanQuery,
        expectedDistrict?.name,
        completedTasks,
        totalTasks
      );
      if (!signal?.aborted) {
        onProgress(snapshot);
      }
    };

    const scheduleEmit = () => {
      if (!onProgress || signal?.aborted) return;
      pendingEmit = true;
      if (coalesceTimer !== null) return;
      coalesceTimer = setTimeout(() => {
        coalesceTimer = null;
        if (pendingEmit && !signal?.aborted) {
          pendingEmit = false;
          void emitSnapshot();
        }
      }, STREAM_COALESCE_MS);
    };

    // Execute all live portal-page fetches in parallel with per-page SWR caching and deduplication.
    await Promise.all(
      liveTasks.map(async ({ adapter, page }) => {
        if (signal?.aborted) return;
        const result = await this.fetchPortalPageWithSwr(
          adapter,
          scanQuery,
          page,
          params.forceRefresh
        );
        if (signal?.aborted) return;
        pageResultsByPortal.get(adapter.meta.id)?.set(page, result);
        completedTasks += 1;
        scheduleEmit();
      })
    );

    if (coalesceTimer !== null) {
      clearTimeout(coalesceTimer);
      coalesceTimer = null;
    }

    const finalResponse = await this.buildScanResponse(
      selectedAdapters,
      pageResultsByPortal,
      params,
      scanQuery,
      expectedDistrict?.name,
      totalTasks,
      totalTasks
    );

    return ok(finalResponse);
  }

  private buildPageCacheKey(
    adapter: IPortalAdapter,
    query: PortalScanQuery,
    page: number
  ): string {
    if (adapter.buildCacheKey) {
      return adapter.buildCacheKey(query, page);
    }
    return JSON.stringify({
      id: adapter.meta.id,
      cityCode: query.cityCode,
      postCode: query.postCode ?? '',
      rooms: [...query.rooms].sort((a, b) => a - b),
      hasParking: query.hasParking,
      minPrice: query.minPrice ?? '',
      maxPrice: query.maxPrice ?? '',
      page,
    });
  }

  private async fetchPortalPageWithSwr(
    adapter: IPortalAdapter,
    query: PortalScanQuery,
    page: number,
    forceRefresh: boolean
  ): Promise<CachedPageResult> {
    const cacheKey = this.buildPageCacheKey(adapter, query, page);
    // Keep shared upstream fetches decoupled from a single client abort so coalesced callers stay resilient.
    const fetcher = () =>
      adapter.fetchPage
        ? adapter.fetchPage(query, page)
        : adapter.fetchLive(query);

    const swr = await this.cache.getOrFetchSwr<PortalFetchOutcome>(cacheKey, fetcher, {
      freshTtlSeconds: env.PORTAL_CACHE_TTL_SECONDS,
      staleTtlSeconds: env.PORTAL_STALE_TTL_SECONDS,
      forceRefresh,
      shouldCache: (val) => {
        const outcome = val as PortalFetchOutcome;
        return outcome.status === 'live' || outcome.status === 'csr-only';
      },
    });

    return {
      outcome: swr.value,
      cached: swr.cached,
      stale: swr.stale,
    };
  }

  private async buildScanResponse(
    selectedAdapters: readonly IPortalAdapter[],
    pageResultsByPortal: ReadonlyMap<PortalId, ReadonlyMap<number, CachedPageResult>>,
    params: PortalScanParams,
    scanQuery: PortalScanQuery,
    expectedDistrictName: string | undefined,
    completedTasks: number,
    totalTasks: number
  ): Promise<PortalScanResponseDto> {
    const portalStatuses: PortalStatusDto[] = [];
    const allRaw: PortalListingRaw[] = [];
    let livePortalCacheCount = 0;
    let livePortalTotalCount = 0;

    for (const adapter of selectedAdapters) {
      const pageMap = pageResultsByPortal.get(adapter.meta.id);
      const sortedEntries = pageMap
        ? [...pageMap.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1])
        : [];

      if (sortedEntries.length === 0) {
        portalStatuses.push({
          id: adapter.meta.id,
          name: adapter.meta.name,
          status: adapter.meta.supportsLiveSsr ? 'live' : 'csr-only',
          fetchedCount: 0,
          searchUrl: adapter.buildSearchUrl(scanQuery, 1),
          message: adapter.meta.supportsLiveSsr ? '載入中…' : '點擊直連官網',
          durationMs: 0,
          pagesFetched: 0,
          hasMore: false,
        });
        continue;
      }

      // Deduplicate same-portal listings across pages in case rankings shifted during concurrent fetches.
      const seenExternalIds = new Set<string>();
      const portalItems: PortalListingRaw[] = [];
      let maxDuration = 0;
      let maxEstimatedTotal: number | undefined;
      let allCached = true;
      let anyStale = false;
      let anyLive = false;
      let fallbackStatus: PortalFetchState = sortedEntries[0].outcome.status;
      let lastMessage = sortedEntries[0].outcome.message;

      for (const entry of sortedEntries) {
        maxDuration = Math.max(maxDuration, entry.outcome.durationMs);
        if (entry.outcome.estimatedTotal !== undefined) {
          maxEstimatedTotal = Math.max(maxEstimatedTotal ?? 0, entry.outcome.estimatedTotal);
        }
        if (!entry.cached) allCached = false;
        if (entry.stale) anyStale = true;
        if (entry.outcome.status === 'live' && entry.outcome.items.length > 0) {
          anyLive = true;
        } else if (fallbackStatus === 'csr-only' && entry.outcome.status !== 'csr-only') {
          fallbackStatus = entry.outcome.status;
          lastMessage = entry.outcome.message;
        }
        for (const item of entry.outcome.items) {
          if (seenExternalIds.has(item.externalId)) continue;
          seenExternalIds.add(item.externalId);
          portalItems.push(item);
        }
      }

      const lastPageEntry = sortedEntries[sortedEntries.length - 1];
      const pagesFetched = adapter.meta.supportsLiveSsr ? sortedEntries.length : 0;
      const hasMore =
        adapter.meta.supportsLiveSsr &&
        params.source !== 'mock' &&
        pagesFetched < MAX_ALLOWED_PAGES &&
        Boolean(lastPageEntry.outcome.hasMore);

      if (adapter.meta.supportsLiveSsr && params.source !== 'mock') {
        livePortalTotalCount += 1;
        if (allCached) livePortalCacheCount += 1;
      }

      const resolvedStatus: PortalFetchState = anyLive ? 'live' : fallbackStatus;
      const summaryMessage = anyLive
        ? `已即時擷取 ${portalItems.length} 筆${pagesFetched > 1 ? `（${pagesFetched} 頁）` : ''}${allCached ? (anyStale ? '・快取秒開(背景更新中)' : '・快取命中') : ''}`
        : lastMessage;

      portalStatuses.push({
        id: adapter.meta.id,
        name: adapter.meta.name,
        status: resolvedStatus,
        fetchedCount: portalItems.length,
        searchUrl: sortedEntries[0].outcome.searchUrl,
        message: summaryMessage,
        durationMs: maxDuration,
        pagesFetched,
        hasMore,
        estimatedTotal: maxEstimatedTotal,
        cached: adapter.meta.supportsLiveSsr ? allCached : false,
        stale: adapter.meta.supportsLiveSsr ? anyStale : false,
      });

      allRaw.push(...portalItems);
    }

    const merged = deduplicatePortalListings(allRaw);
    const trackerEvals = await this.tracker.evaluateAndRecordBatch(
      merged.map((m) => ({
        dedupeKey: m.dedupeKey,
        price: m.minPrice,
        portalIds: m.offers.map((o) => o.portalId),
      }))
    );

    const subarea = findSubareaById(params.sid);
    const keywordLower = (params.keyword ?? '').trim().toLowerCase();
    const filtered: AggregatedPortalListingDto[] = [];

    for (const item of merged) {
      if (params.excludeNonResidential && isExcludedNonResidential(item.title, item.categoryLabel)) {
        continue;
      }
      if (params.hasParking && item.parkingStatus === 'no') {
        continue;
      }
      if (expectedDistrictName && item.district && item.district !== expectedDistrictName) {
        continue;
      }
      if (subarea && !matchesSubarea(item, subarea)) {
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
          cityCode: params.cityCode,
          city: item.city,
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

    const spreadItems = applyDistrictMarkerSpread(sortAggregatedListings(filtered, params.sortBy));
    const liveSuccessCount = portalStatuses.filter((s) => s.status === 'live' && s.fetchedCount > 0).length;
    const mockCount = portalStatuses.filter((s) => s.status === 'mock').length;
    const hasMorePages = portalStatuses.some((s) => s.hasMore);
    const cached = livePortalTotalCount > 0 && livePortalCacheCount === livePortalTotalCount;

    return {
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
      maxPages: params.maxPages,
      hasMorePages,
      completedTasks,
      totalTasks,
    };
  }
}

function matchesSubarea(
  item: Pick<
    MergedRawListing,
    'title' | 'address' | 'communityName' | 'tags' | 'latitude' | 'longitude' | 'coordinateQuality'
  >,
  subarea: SubareaOptionDto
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
