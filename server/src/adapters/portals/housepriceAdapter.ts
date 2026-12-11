import { findDistrictRecord } from '../../data/taiwanLocations.js';
import type { ParkingStatus, PortalListingRaw } from '../../types/portalDto.js';
import {
  decodeHtmlEntities,
  fetchPortalHtml,
  inferBuildingCategory,
  parseLayoutText,
  resolveCityInfo,
  resolveDistrictInfo,
  stripHtmlTags,
  type IPortalAdapter,
  type PortalFetchOutcome,
  type PortalScanQuery,
} from './portalAdapter.js';

const HOUSEPRICE_PAGE_SIZE = 20;
const HOUSEPRICE_TIMEOUT_MS = 7000;

/**
 * 5168 實價登錄比價王 Adapter: parses public SSR listing cards aggregating multiple
 * Taiwan real-estate brokers, including community names, age, and `?p=N` pagination.
 */
export class HousepriceAdapter implements IPortalAdapter {
  readonly meta = {
    id: 'houseprice' as const,
    name: '5168 比價王',
    shortName: '5168',
    domain: 'buy.houseprice.tw',
    supportsLiveSsr: true,
    pageSize: HOUSEPRICE_PAGE_SIZE,
  };

  buildSearchUrl(query: PortalScanQuery, page = 1): string {
    const city = resolveCityInfo(query.cityCode);
    const district = resolveDistrictInfo(query.cityCode, query.postCode, query.districtName);

    const segments: string[] = [`${encodeURIComponent(city.name)}_city`];
    if (district) {
      segments.push(`${encodeURIComponent(district.name)}_zip`);
    }
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      segments.push(`${query.minPrice ?? 0}-${query.maxPrice ?? 99999}_price`);
    }

    const base = `https://buy.houseprice.tw/list/${segments.join('/')}/`;
    return page > 1 ? `${base}?p=${page}` : base;
  }

  buildCacheKey(query: PortalScanQuery, page: number): string {
    return JSON.stringify({
      id: this.meta.id,
      cityCode: query.cityCode,
      postCode: query.postCode ?? '',
      minPrice: query.minPrice ?? '',
      maxPrice: query.maxPrice ?? '',
      page,
    });
  }

  fetchLive(query: PortalScanQuery): Promise<PortalFetchOutcome> {
    return this.fetchPage(query, 1);
  }

  async fetchPage(
    query: PortalScanQuery,
    page: number,
    signal?: AbortSignal
  ): Promise<PortalFetchOutcome> {
    const started = Date.now();
    const pageUrl = this.buildSearchUrl(query, page);
    const displayUrl = this.buildSearchUrl(query, 1);
    const city = resolveCityInfo(query.cityCode);
    const district = resolveDistrictInfo(query.cityCode, query.postCode, query.districtName);

    try {
      const { status, html, isCloudflareBlock } = await fetchPortalHtml(
        pageUrl,
        HOUSEPRICE_TIMEOUT_MS,
        signal
      );

      if (isCloudflareBlock) {
        return {
          id: this.meta.id,
          name: this.meta.name,
          status: 'blocked',
          items: [],
          searchUrl: displayUrl,
          message: `5168 比價王回應 HTTP ${status}（防護限制），請點擊直連前往搜尋頁`,
          durationMs: Date.now() - started,
          page,
          hasMore: false,
        };
      }

      if (status !== 200) {
        return {
          id: this.meta.id,
          name: this.meta.name,
          status: 'error',
          items: [],
          searchUrl: displayUrl,
          message: `5168 比價王回應 HTTP ${status}`,
          durationMs: Date.now() - started,
          page,
          hasMore: false,
        };
      }

      const items = parseHousepriceSsrHtml(html, {
        cityCode: query.cityCode,
        cityName: city.name,
        expectedDistrictName: district?.name,
        defaultLat: district?.lat ?? city.lat,
        defaultLng: district?.lng ?? city.lng,
      });

      const hasMore = items.length >= 16;

      return {
        id: this.meta.id,
        name: this.meta.name,
        status: items.length > 0 ? 'live' : 'csr-only',
        items,
        searchUrl: displayUrl,
        message:
          items.length > 0
            ? `已即時擷取 ${items.length} 筆 5168 公開物件`
            : '此條件目前 5168 比價王查無公開物件',
        durationMs: Date.now() - started,
        page,
        hasMore,
      };
    } catch (error) {
      return {
        id: this.meta.id,
        name: this.meta.name,
        status: 'error',
        items: [],
        searchUrl: displayUrl,
        message: error instanceof Error ? error.message : '連線逾時',
        durationMs: Date.now() - started,
        page,
        hasMore: false,
      };
    }
  }
}

interface ParseHousepriceOptions {
  readonly cityCode: string;
  readonly cityName: string;
  readonly expectedDistrictName?: string;
  readonly defaultLat: number;
  readonly defaultLng: number;
}

export function parseHousepriceSsrHtml(
  html: string,
  opts: ParseHousepriceOptions
): PortalListingRaw[] {
  const cardMatches = [...html.matchAll(/<li class="group flex[\s\S]*?<\/li>/gi)];
  const results: PortalListingRaw[] = [];
  const seenIds = new Set<string>();

  for (const m of cardMatches) {
    const block = m[0];

    const urlMatch = block.match(/href="(https:\/\/buy\.houseprice\.tw\/house\/([^"\/]+)\/?)"/i);
    const url = urlMatch?.[1];
    const externalKey = urlMatch?.[2];
    if (!url || !externalKey || seenIds.has(externalKey)) continue;

    const titleMatch =
      block.match(/<h3[^>]*>[\s\S]*?<a[^>]*title="([^"]+)"/i) ??
      block.match(/<h3[^>]*>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i);
    const title = titleMatch?.[1] ? decodeHtmlEntities(stripHtmlTags(titleMatch[1])) : '';

    const priceMatch = block.match(
      /text-c-orange-700[^>]*>\s*([\d,]+(?:\.\d+)?)\s*<\/span>\s*<span[^>]*>\s*萬/i
    );
    const totalPrice = priceMatch?.[1] ? Number(priceMatch[1].replace(/,/g, '')) : 0;

    if (!title || !Number.isFinite(totalPrice) || totalPrice <= 0) continue;
    seenIds.add(externalKey);

    const imgMatch = block.match(/<img[^>]*src="([^"]+)"/i);
    const coverImage = imgMatch?.[1] ? decodeHtmlEntities(imgMatch[1]) : '';

    const pingMatch = block.match(/建物\s*([\d.]+)\s*坪/);
    const totalPing = pingMatch?.[1] ? Number(pingMatch[1]) : 0;

    const layout = parseLayoutText(block);

    const ageMatch = block.match(/<span>\s*([\d.]+)\s*年\s*<\/span>/);
    const houseAge = ageMatch?.[1] ? Number(ageMatch[1]) : null;

    const floorMatch = block.match(/<span>\s*(-?\d+)\s*\/\s*(\d+)\s*樓\s*<\/span>/);
    const floor = floorMatch ? Number(floorMatch[1]) : null;
    const totalFloor = floorMatch ? Number(floorMatch[2]) : null;

    const addressMatch = block.match(/fa-map-marker-alt[\s\S]*?<div[^>]*>([\s\S]*?)<\/div>/i);
    const rawAddress = addressMatch?.[1] ? stripHtmlTags(addressMatch[1]) : '';
    const districtMatch = rawAddress.match(/^([^\s區鄉鎮市]{1,4}[區鄉鎮市])/);
    const district = districtMatch?.[1] || opts.expectedDistrictName || '';
    const cleanAddress = rawAddress.replace(new RegExp(`^${district}`), '').trim() || rawAddress;

    const communityMatch = block.match(/fa-building[\s\S]*?<div[^>]*>([\s\S]*?)<\/div>/i);
    const communityName = communityMatch?.[1] ? stripHtmlTags(communityMatch[1]) : '';

    const unitMatch = block.match(/單價\s*([\d.]+)\s*萬/);
    const parsedUnit = unitMatch?.[1] ? Number(unitMatch[1]) : null;
    const unitPrice =
      parsedUnit !== null && Number.isFinite(parsedUnit) && parsedUnit > 0
        ? parsedUnit
        : totalPing > 0
          ? Number((totalPrice / totalPing).toFixed(1))
          : null;

    const hasParkingBadge = /\(\s*含車位\s*\)/.test(block);
    const explicitNo = title.includes('無車位') || title.includes('不含車位');
    const explicitYes =
      hasParkingBadge ||
      title.includes('車位') ||
      title.includes('平車') ||
      title.includes('坡平') ||
      title.includes('雙車') ||
      title.includes('含車') ||
      title.includes('房車');
    const parkingStatus: ParkingStatus = explicitNo ? 'no' : explicitYes ? 'yes' : 'unknown';

    const districtGeo = findDistrictRecord(opts.cityCode, undefined, district);
    const tags: string[] = [];
    if (communityName) tags.push(communityName);
    if (hasParkingBadge) tags.push('含車位');

    results.push({
      portalId: 'houseprice',
      portalName: '5168 比價王',
      externalId: `hp-${externalKey}`,
      title,
      url,
      communityName,
      builderName: null,
      city: opts.cityName,
      district,
      address: cleanAddress || district,
      totalPrice,
      unitPrice,
      totalPing: Number.isFinite(totalPing) ? totalPing : 0,
      rooms: layout.rooms,
      livingRooms: layout.livingRooms,
      bathrooms: layout.bathrooms,
      floor,
      totalFloor,
      houseAge,
      buildingCategory: inferBuildingCategory(title),
      categoryLabel: '住宅',
      hasParking: parkingStatus === 'yes',
      parkingStatus,
      latitude: districtGeo?.lat ?? opts.defaultLat,
      longitude: districtGeo?.lng ?? opts.defaultLng,
      coordinateQuality: 'district',
      coverImage: coverImage.startsWith('http') ? coverImage : '',
      updatedText: '5168 即時公開',
      tags,
    });
  }

  return results;
}
