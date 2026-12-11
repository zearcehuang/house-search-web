import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type {
  IPortalAdapter,
  PortalFetchOutcome,
  PortalScanQuery,
} from '../adapters/portals/portalAdapter.js';
import { createApp } from '../app.js';
import { TtlCache } from '../services/cacheService.js';
import { MultiPortalScanService } from '../services/multiPortalScanService.js';
import { PortalTrackerStore } from '../services/portalTrackerStore.js';

describe('MultiPortalScanService & Portal Routes', () => {
  it('merges cross-platform duplicates, computes price spread, excludes storefronts, and filters Tier 0-2', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'portal-tracker-'));
    const tracker = new PortalTrackerStore(path.join(tmpDir, 'tracker.json'));
    const service = new MultiPortalScanService(undefined, new TtlCache(), tracker);

    const res = await service.scan({
      portals: ['591', 'rakuya', 'sinyi', 'yungching', 'etwarm', 'hbhousing'],
      cityCode: 'B',
      rooms: [2, 3],
      buildingTypes: [],
      builderTiers: ['tier0', 'tier1', 'tier2'],
      builderIds: [],
      includeSubsidiaries: true,
      hasParking: true,
      excludeNonResidential: true,
      newOnly: false,
      priceDropOnly: false,
      multiPortalOnly: false,
      sortBy: 'portal_count',
      source: 'mock',
      forceRefresh: true,
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const liren = res.value.items.find((i) => i.communityName === '理仁柏舍');
    expect(liren).toBeDefined();
    expect(liren?.portalCount).toBe(3);
    expect(liren?.minPrice).toBe(3620);
    expect(liren?.maxPrice).toBe(3680);
    expect(liren?.builderMatch?.tier).toBe('tier0');
    expect(liren?.builderMatch?.isSubsidiary).toBe(true);
    expect(liren?.isNew).toBe(true);

    // Storefront must be excluded
    expect(res.value.items.some((i) => i.title.includes('金店面'))).toBe(false);

    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('filters by hasParking and spreads identical district coordinates via spiral jitter', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'portal-jitter-'));
    const tracker = new PortalTrackerStore(path.join(tmpDir, 'tracker.json'));

    const stubAdapter: IPortalAdapter = {
      meta: {
        id: '591',
        name: '591 售屋網',
        shortName: '591',
        domain: 'sale.591.com.tw',
        supportsLiveSsr: true,
      },
      buildSearchUrl: () => 'https://sale.591.com.tw/',
      fetchLive: async (_query: PortalScanQuery): Promise<PortalFetchOutcome> => ({
        id: '591',
        name: '591 售屋網',
        status: 'live',
        searchUrl: 'https://sale.591.com.tw/',
        message: 'ok',
        durationMs: 5,
        items: [
          {
            portalId: '591',
            portalName: '591 售屋網',
            externalId: 'a1',
            title: '新莊副都心三房含車位',
            communityName: '新莊副都心A',
            builderName: null,
            city: '新北市',
            district: '新莊區',
            address: '中央路100號',
            totalPrice: 2200,
            unitPrice: 55,
            totalPing: 40,
            rooms: 3,
            livingRooms: 2,
            bathrooms: 2,
            floor: 8,
            totalFloor: 15,
            houseAge: 5,
            buildingCategory: 0,
            categoryLabel: '大樓',
            hasParking: true,
            parkingStatus: 'yes',
            latitude: 25.0375,
            longitude: 121.4503,
            coordinateQuality: 'district',
            coverImage: '',
            url: 'https://sale.591.com.tw/home/house/detail/2/1.html',
            updatedText: '1分鐘前',
            tags: ['含車位'],
          },
          {
            portalId: '591',
            portalName: '591 售屋網',
            externalId: 'a2',
            title: '新莊中正路二房含車位',
            communityName: '新莊中正B',
            builderName: null,
            city: '新北市',
            district: '新莊區',
            address: '中正路200號',
            totalPrice: 1650,
            unitPrice: 52,
            totalPing: 31.7,
            rooms: 2,
            livingRooms: 1,
            bathrooms: 1,
            floor: 6,
            totalFloor: 12,
            houseAge: 7,
            buildingCategory: 0,
            categoryLabel: '大樓',
            hasParking: true,
            parkingStatus: 'yes',
            latitude: 25.0375,
            longitude: 121.4503,
            coordinateQuality: 'district',
            coverImage: '',
            url: 'https://sale.591.com.tw/home/house/detail/2/2.html',
            updatedText: '2分鐘前',
            tags: ['含車位'],
          },
          {
            portalId: '591',
            portalName: '591 售屋網',
            externalId: 'a3',
            title: '新莊無車位雅緻二房',
            communityName: '新莊幸福C',
            builderName: null,
            city: '新北市',
            district: '新莊區',
            address: '幸福路50號',
            totalPrice: 1280,
            unitPrice: 49,
            totalPing: 26,
            rooms: 2,
            livingRooms: 1,
            bathrooms: 1,
            floor: 4,
            totalFloor: 10,
            houseAge: 12,
            buildingCategory: 0,
            categoryLabel: '大樓',
            hasParking: false,
            parkingStatus: 'no',
            latitude: 25.0375,
            longitude: 121.4503,
            coordinateQuality: 'district',
            coverImage: '',
            url: 'https://sale.591.com.tw/home/house/detail/2/3.html',
            updatedText: '3分鐘前',
            tags: [],
          },
        ],
      }),
    };

    const service = new MultiPortalScanService([stubAdapter], new TtlCache(), tracker);

    const withParking = await service.scan({
      portals: ['591'],
      cityCode: 'F',
      postCode: '242',
      rooms: [2, 3],
      buildingTypes: [],
      builderTiers: [],
      builderIds: [],
      includeSubsidiaries: true,
      hasParking: true,
      excludeNonResidential: true,
      newOnly: false,
      priceDropOnly: false,
      multiPortalOnly: false,
      sortBy: 'newest',
      source: 'auto',
      forceRefresh: true,
    });

    expect(withParking.ok).toBe(true);
    if (!withParking.ok) return;
    expect(withParking.value.items).toHaveLength(2);
    expect(withParking.value.items.every((i) => i.hasParking)).toBe(true);
    // Identical district-center markers must be spread apart so pins do not overlap
    const [first, second] = withParking.value.items;
    const samePoint = first.latitude === second.latitude && first.longitude === second.longitude;
    expect(samePoint).toBe(false);

    const withoutParkingFilter = await service.scan({
      portals: ['591'],
      cityCode: 'F',
      postCode: '242',
      rooms: [2, 3],
      buildingTypes: [],
      builderTiers: [],
      builderIds: [],
      includeSubsidiaries: true,
      hasParking: false,
      excludeNonResidential: true,
      newOnly: false,
      priceDropOnly: false,
      multiPortalOnly: false,
      sortBy: 'newest',
      source: 'auto',
      forceRefresh: true,
    });

    expect(withoutParkingFilter.ok).toBe(true);
    if (!withoutParkingFilter.ok) return;
    expect(withoutParkingFilter.value.items).toHaveLength(3);

    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('tracks price drop on subsequent scan via PortalTrackerStore', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'portal-drop-'));
    const tracker = new PortalTrackerStore(path.join(tmpDir, 'tracker.json'));

    const first = await tracker.evaluateAndRecordBatch(
      [{ dedupeKey: '台中市西屯區理仁柏舍|36|F19|R3', price: 3680, portalIds: ['591'] }],
      new Date('2026-12-01T00:00:00Z')
    );
    expect(first.get('台中市西屯區理仁柏舍|36|F19|R3')?.isNew).toBe(true);
    expect(first.get('台中市西屯區理仁柏舍|36|F19|R3')?.isPriceDropped).toBe(false);

    const second = await tracker.evaluateAndRecordBatch(
      [{ dedupeKey: '台中市西屯區理仁柏舍|36|F19|R3', price: 3580, portalIds: ['591', 'sinyi'] }],
      new Date('2026-12-09T00:00:00Z')
    );
    const eval2 = second.get('台中市西屯區理仁柏舍|36|F19|R3');
    expect(eval2?.isNew).toBe(false);
    expect(eval2?.isPriceDropped).toBe(true);
    expect(eval2?.priceDropAmount).toBe(100);

    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('exposes /api/v1/portals and validates /api/v1/portals/scan parameters', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'portal-api-'));
    const multiPortalService = new MultiPortalScanService(
      undefined,
      new TtlCache(),
      new PortalTrackerStore(path.join(tmpDir, 'tracker.json'))
    );
    const app = createApp({ multiPortalService, disableRateLimit: true });

    const catalogRes = await request(app).get('/api/v1/portals');
    expect(catalogRes.status).toBe(200);
    expect(catalogRes.body.portals).toHaveLength(8);
    expect(catalogRes.body.portals.some((p: { id: string }) => p.id === 'housefun')).toBe(true);
    expect(catalogRes.body.portals.some((p: { id: string }) => p.id === 'houseprice')).toBe(true);

    const scanRes = await request(app).get(
      '/api/v1/portals/scan?cityCode=F&postCode=242&source=mock'
    );
    expect(scanRes.status).toBe(200);
    expect(scanRes.body.portalStatuses).toHaveLength(8);
    expect(scanRes.body.items.length).toBeGreaterThan(0);

    // SSE progressive stream endpoint emits valid done payload
    const streamRes = await request(app).get(
      '/api/v1/portals/scan/stream?cityCode=F&postCode=242&source=mock'
    );
    expect(streamRes.status).toBe(200);
    expect(streamRes.headers['content-type']).toContain('text/event-stream');
    expect(streamRes.text).toContain('event: done');

    const badRes = await request(app).get('/api/v1/portals/scan?portals=unknown_site');
    expect(badRes.status).toBe(400);
    expect(badRes.headers['content-type']).toContain('application/problem+json');

    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('fetches multiple pages in parallel, deduplicates across pages, and uses per-portal SWR cache', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'portal-multipage-'));
    const tracker = new PortalTrackerStore(path.join(tmpDir, 'tracker.json'));
    const fetchedPages: number[] = [];

    const multiPageAdapter: IPortalAdapter = {
      meta: {
        id: '591',
        name: '591 售屋網',
        shortName: '591',
        domain: 'sale.591.com.tw',
        supportsLiveSsr: true,
        pageSize: 30,
      },
      buildSearchUrl: (_q, page = 1) => `https://sale.591.com.tw/?page=${page}`,
      buildCacheKey: (q, page) => `591:${q.cityCode}:${q.postCode ?? ''}:${page}`,
      fetchLive: async () => {
        throw new Error('fetchPage should be preferred');
      },
      fetchPage: async (_query: PortalScanQuery, page: number): Promise<PortalFetchOutcome> => {
        fetchedPages.push(page);
        return {
          id: '591',
          name: '591 售屋網',
          status: 'live',
          searchUrl: 'https://sale.591.com.tw/',
          message: 'ok',
          durationMs: 10,
          page,
          hasMore: page < 5,
          items: [
            {
              portalId: '591',
              portalName: '591 售屋網',
              externalId: `591-p${page}`,
              title: `新莊中正路第${page}頁好宅含車位`,
              communityName: `幸福社區P${page}`,
              builderName: null,
              city: '新北市',
              district: '新莊區',
              address: `中正路${page}00號`,
              totalPrice: 1800 + page * 100,
              unitPrice: 52,
              totalPing: 35,
              rooms: 3,
              livingRooms: 2,
              bathrooms: 2,
              floor: page + 2,
              totalFloor: 15,
              houseAge: 8,
              buildingCategory: 0,
              categoryLabel: '大樓',
              hasParking: true,
              parkingStatus: 'yes',
              latitude: 25.0438,
              longitude: 121.4514,
              coordinateQuality: 'exact',
              coverImage: '',
              url: `https://sale.591.com.tw/home/house/detail/2/${page}.html`,
              updatedText: '1分鐘前',
              tags: [],
            },
          ],
        };
      },
    };

    const service = new MultiPortalScanService([multiPageAdapter], new TtlCache(), tracker);

    const first = await service.scan({
      portals: ['591'],
      cityCode: 'F',
      postCode: '242',
      rooms: [2, 3],
      buildingTypes: [],
      builderTiers: [],
      builderIds: [],
      includeSubsidiaries: true,
      hasParking: true,
      excludeNonResidential: true,
      newOnly: false,
      priceDropOnly: false,
      multiPortalOnly: false,
      sortBy: 'price_asc',
      source: 'auto',
      maxPages: 3,
      forceRefresh: false,
    });

    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(fetchedPages.sort()).toEqual([1, 2, 3]);
    expect(first.value.items).toHaveLength(3);
    expect(first.value.cached).toBe(false);
    expect(first.value.hasMorePages).toBe(true);
    expect(first.value.portalStatuses[0].pagesFetched).toBe(3);

    // Second scan with different keyword/sid still hits per-portal page cache (zero extra upstream calls)
    const second = await service.scan({
      portals: ['591'],
      cityCode: 'F',
      postCode: '242',
      sid: '11051',
      rooms: [2, 3],
      buildingTypes: [],
      builderTiers: [],
      builderIds: [],
      includeSubsidiaries: true,
      hasParking: true,
      excludeNonResidential: true,
      newOnly: false,
      priceDropOnly: false,
      multiPortalOnly: false,
      keyword: '第2頁',
      sortBy: 'price_asc',
      source: 'auto',
      maxPages: 3,
      forceRefresh: false,
    });

    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(fetchedPages).toHaveLength(3);
    expect(second.value.cached).toBe(true);
    expect(second.value.items).toHaveLength(1);
    expect(second.value.items[0].id).toBe('591-p2');

    await fs.rm(tmpDir, { recursive: true, force: true });
  });
});
