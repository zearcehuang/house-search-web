import {
  resolveCityInfo,
  resolveDistrictInfo,
  type IPortalAdapter,
  type PortalFetchOutcome,
  type PortalScanQuery,
} from './portalAdapter.js';

/**
 * 樂屋網 Adapter: builds accurate pre-filled search URL in 0ms without wasting upstream HTTP probes.
 * Strictly never bypasses Cloudflare challenges.
 */
export class RakuyaPortalAdapter implements IPortalAdapter {
  readonly meta = {
    id: 'rakuya' as const,
    name: '樂屋網',
    shortName: '樂屋網',
    domain: 'www.rakuya.com.tw',
    supportsLiveSsr: false,
  };

  buildSearchUrl(query: PortalScanQuery): string {
    const city = resolveCityInfo(query.cityCode);
    const params = new URLSearchParams({
      city: city.rakuyaCity,
      sort: '11',
    });
    if (query.postCode) params.set('zipcode', query.postCode);
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      params.set('price', `${query.minPrice ?? 0}~${query.maxPrice ?? ''}`);
    }
    if (query.rooms.length > 0) {
      params.set('room', query.rooms.join(','));
    }
    return `https://www.rakuya.com.tw/sell/result?${params.toString()}`;
  }

  async fetchLive(query: PortalScanQuery): Promise<PortalFetchOutcome> {
    return {
      id: this.meta.id,
      name: this.meta.name,
      status: 'csr-only',
      items: [],
      searchUrl: this.buildSearchUrl(query),
      message: '樂屋網採 Cloudflare 防護，點擊直連可直接開啟預填條件頁',
      durationMs: 0,
      hasMore: false,
    };
  }
}

/**
 * 信義房屋 Adapter: builds accurate Sinyi pre-filled URL in 0ms without blocking scan latency.
 */
export class SinyiPortalAdapter implements IPortalAdapter {
  readonly meta = {
    id: 'sinyi' as const,
    name: '信義房屋',
    shortName: '信義',
    domain: 'www.sinyi.com.tw',
    supportsLiveSsr: false,
  };

  buildSearchUrl(query: PortalScanQuery): string {
    const city = resolveCityInfo(query.cityCode);
    const segments: string[] = [city.sinyiSlug];
    if (query.postCode) segments.push(`${query.postCode}-zip`);
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      segments.push(`${query.minPrice ?? 0}-${query.maxPrice ?? 99999}-price`);
    }
    if (query.rooms.length > 0) {
      segments.push(`${Math.min(...query.rooms)}-up-room`);
    }
    return `https://www.sinyi.com.tw/buy/list/${segments.join('/')}/default-desc/index`;
  }

  async fetchLive(query: PortalScanQuery): Promise<PortalFetchOutcome> {
    return {
      id: this.meta.id,
      name: this.meta.name,
      status: 'csr-only',
      items: [],
      searchUrl: this.buildSearchUrl(query),
      message: '信義列表 API 採瀏覽器端動態 Token 載入，點擊直連即可開啟預填搜尋頁',
      durationMs: 0,
      hasMore: false,
    };
  }
}

/**
 * 永慶房仲網 Adapter: builds Yungching region/district pre-filled URL in 0ms.
 */
export class YungchingPortalAdapter implements IPortalAdapter {
  readonly meta = {
    id: 'yungching' as const,
    name: '永慶房仲網',
    shortName: '永慶',
    domain: 'buy.yungching.com.tw',
    supportsLiveSsr: false,
  };

  buildSearchUrl(query: PortalScanQuery): string {
    const city = resolveCityInfo(query.cityCode);
    const district = resolveDistrictInfo(query.cityCode, query.postCode, query.districtName);
    const regionPart = district ? `${city.name}-${district.name}_c` : `${city.name}-_c`;
    const pricePart =
      query.minPrice !== undefined || query.maxPrice !== undefined
        ? `/${query.minPrice ?? 0}-${query.maxPrice ?? ''}_price`
        : '';
    return `https://buy.yungching.com.tw/region/${encodeURIComponent(regionPart)}${pricePart}/`;
  }

  async fetchLive(query: PortalScanQuery): Promise<PortalFetchOutcome> {
    return {
      id: this.meta.id,
      name: this.meta.name,
      status: 'csr-only',
      items: [],
      searchUrl: this.buildSearchUrl(query),
      message: '永慶列表採前端非同步載入（永慶系物件亦同步涵蓋於好房網），點擊直連前往官網',
      durationMs: 0,
      hasMore: false,
    };
  }
}

/**
 * 東森房屋 Adapter: builds Etwarm pre-filled buy search URL in 0ms.
 */
export class EtwarmPortalAdapter implements IPortalAdapter {
  readonly meta = {
    id: 'etwarm' as const,
    name: '東森房屋',
    shortName: '東森',
    domain: 'www.etwarm.com.tw',
    supportsLiveSsr: false,
  };

  buildSearchUrl(query: PortalScanQuery): string {
    const city = resolveCityInfo(query.cityCode);
    const district = resolveDistrictInfo(query.cityCode, query.postCode, query.districtName);
    const params = new URLSearchParams({
      searchKind: 'buy',
      city: city.name,
      sort: 'NEWEST',
    });
    if (district) params.set('area', district.name);
    if (query.minPrice !== undefined) params.set('priceMin', String(query.minPrice));
    if (query.maxPrice !== undefined) params.set('priceMax', String(query.maxPrice));
    return `https://www.etwarm.com.tw/houses?${params.toString()}`;
  }

  async fetchLive(query: PortalScanQuery): Promise<PortalFetchOutcome> {
    return {
      id: this.meta.id,
      name: this.meta.name,
      status: 'csr-only',
      items: [],
      searchUrl: this.buildSearchUrl(query),
      message: '東森房屋採前端動態渲染清單，點擊直連即可開啟預填搜尋頁',
      durationMs: 0,
      hasMore: false,
    };
  }
}
