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

const HOUSEFUN_PAGE_SIZE = 30;
const HOUSEFUN_TIMEOUT_MS = 7000;

/**
 * 好房網 HouseFun Adapter: parses public SSR listing cards with exact GPS coordinates
 * and supports `?pg=N` pagination across Taiwan cities and districts.
 */
export class HousefunAdapter implements IPortalAdapter {
  readonly meta = {
    id: 'housefun' as const,
    name: '好房網',
    shortName: '好房網',
    domain: 'buy.housefun.com.tw',
    supportsLiveSsr: true,
    pageSize: HOUSEFUN_PAGE_SIZE,
  };

  buildSearchUrl(query: PortalScanQuery, page = 1): string {
    const city = resolveCityInfo(query.cityCode);
    const district = resolveDistrictInfo(query.cityCode, query.postCode, query.districtName);
    const regionSegment = district
      ? `${encodeURIComponent(`${city.name}-${district.name}`)}_c`
      : `${encodeURIComponent(city.name)}_c`;

    const segments = [regionSegment];
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      segments.push(`${query.minPrice ?? 0}-${query.maxPrice ?? 99999}_price`);
    }

    const params = new URLSearchParams({ od: 'UpdateDown' });
    if (page > 1) {
      params.set('pg', String(page));
    }

    return `https://buy.housefun.com.tw/region/${segments.join('/')}/?${params.toString()}`;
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
        HOUSEFUN_TIMEOUT_MS,
        signal
      );

      if (isCloudflareBlock) {
        return {
          id: this.meta.id,
          name: this.meta.name,
          status: 'blocked',
          items: [],
          searchUrl: displayUrl,
          message: `好房網回應 HTTP ${status}（防護限制），請點擊直連前往預填搜尋頁`,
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
          message: `好房網回應 HTTP ${status}`,
          durationMs: Date.now() - started,
          page,
          hasMore: false,
        };
      }

      const items = parseHousefunSsrHtml(html, {
        cityCode: query.cityCode,
        cityName: city.name,
        expectedDistrictName: district?.name,
        defaultLat: district?.lat ?? city.lat,
        defaultLng: district?.lng ?? city.lng,
      });

      const hasMore = items.length >= 25;

      return {
        id: this.meta.id,
        name: this.meta.name,
        status: items.length > 0 ? 'live' : 'csr-only',
        items,
        searchUrl: displayUrl,
        message:
          items.length > 0
            ? `已即時擷取 ${items.length} 筆好房網公開物件`
            : '此條件目前好房網查無公開物件',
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

interface ParseHousefunOptions {
  readonly cityCode: string;
  readonly cityName: string;
  readonly expectedDistrictName?: string;
  readonly defaultLat: number;
  readonly defaultLng: number;
}

export function parseHousefunSsrHtml(
  html: string,
  opts: ParseHousefunOptions
): PortalListingRaw[] {
  const sections = html.split(/<section[^>]*class="[^"]*m-list-obj[^"]*"[^>]*>/i).slice(1);
  const results: PortalListingRaw[] = [];
  const seenIds = new Set<string>();

  for (const rawSection of sections) {
    const block = rawSection.split('</section>')[0] ?? rawSection;

    const idMatch = block.match(/\/buy\/house\/(\d+)/);
    const houseId = idMatch?.[1];
    if (!houseId || seenIds.has(houseId)) continue;

    const titleMatch =
      block.match(/<div class="casename">[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i) ??
      block.match(/alt="([^"]+)"/i);
    const title = titleMatch?.[1] ? stripHtmlTags(titleMatch[1]) : '';

    const priceMatch =
      block.match(/class="discount-price"[\s\S]*?<em class="number">\s*([\d,]+(?:\.\d+)?)\s*<\/em>/i) ??
      block.match(/<em class="number">\s*([\d,]+)\s*<\/em>\s*<em class="postfix">萬<\/em>/i);
    const totalPrice = priceMatch?.[1] ? Number(priceMatch[1].replace(/,/g, '')) : 0;

    if (!title || !Number.isFinite(totalPrice) || totalPrice <= 0) continue;
    seenIds.add(houseId);

    const imgMatch = block.match(/<figure[\s\S]*?<img[^>]*src="([^"]+)"/i);
    const coverImage = imgMatch?.[1] ? decodeHtmlEntities(imgMatch[1]) : '';

    const addressMatch = block.match(/<address[^>]*>([\s\S]*?)<\/address>/i);
    const fullAddress = addressMatch?.[1] ? stripHtmlTags(addressMatch[1]) : '';
    const withoutCity = fullAddress.replace(/^[台臺]?[^\s市縣]{2,3}[市縣]/, '').trim();
    const districtMatch = withoutCity.match(/^([^\s市縣區鄉鎮]{1,4}[區鄉鎮市])/);
    const district = districtMatch?.[1] || opts.expectedDistrictName || '';
    const cleanAddress = withoutCity.replace(new RegExp(`^${district}`), '').trim();

    const latMatch = block.match(/data-latitude="([0-9.]+)"/i);
    const lngMatch = block.match(/data-longitude="([0-9.]+)"/i);
    const rawLat = latMatch?.[1] ? Number(latMatch[1]) : null;
    const rawLng = lngMatch?.[1] ? Number(lngMatch[1]) : null;
    const hasExactCoords =
      rawLat !== null &&
      rawLng !== null &&
      Number.isFinite(rawLat) &&
      Number.isFinite(rawLng) &&
      rawLat > 20 &&
      rawLng > 118;

    const pingMatch = block.match(
      /class="ping-number"[\s\S]*?<em class="number">\s*([\d.]+)\s*<\/em>/i
    );
    const totalPing = pingMatch?.[1] ? Number(pingMatch[1]) : 0;

    const patternMatch = block.match(/<em class="pattern">([\s\S]*?)<\/em>/i);
    const layout = parseLayoutText(patternMatch?.[1] ? stripHtmlTags(patternMatch[1]) : '');

    const floorMatch = block.match(/<span class="floor">([\s\S]*?)<\/span>/i);
    const floorText = floorMatch?.[1] ? stripHtmlTags(floorMatch[1]) : '';
    const floorNums = floorText.match(/(-?\d+)\s*\/\s*(\d+)/);
    const floor = floorNums ? Number(floorNums[1]) : null;
    const totalFloor = floorNums ? Number(floorNums[2]) : null;

    const ageMatch = block.match(/(\d+(?:\.\d+)?)\s*年/);
    const houseAge = ageMatch?.[1] ? Number(ageMatch[1]) : null;

    const unitPriceMatch = block.match(/([\d.]+)\s*萬\/坪/);
    const parsedUnitPrice = unitPriceMatch?.[1] ? Number(unitPriceMatch[1]) : null;
    const unitPrice =
      parsedUnitPrice !== null && Number.isFinite(parsedUnitPrice) && parsedUnitPrice > 0
        ? parsedUnitPrice
        : totalPing > 0
          ? Number((totalPrice / totalPing).toFixed(1))
          : null;

    const parkMatch = block.match(/<em class="park">([\s\S]*?)<\/em>/i);
    const parkText = parkMatch?.[1] ? stripHtmlTags(parkMatch[1]) : '';
    const explicitNo =
      parkText.includes('無車位') ||
      title.includes('無車位') ||
      title.includes('不含車位');
    const explicitYes =
      (parkText.includes('車位') && !explicitNo) ||
      title.includes('車位') ||
      title.includes('平車') ||
      title.includes('坡平') ||
      title.includes('雙車') ||
      title.includes('含車') ||
      title.includes('房車');
    const parkingStatus: ParkingStatus = explicitNo ? 'no' : explicitYes ? 'yes' : 'unknown';

    const updateMatch = block.match(/<em class="update">([\s\S]*?)<\/em>/i);
    const updatedText = updateMatch?.[1] ? stripHtmlTags(updateMatch[1]) : '好房網即時公開';

    const brandMatch = block.match(/<em class="brand">([\s\S]*?)<\/em>/i);
    const brandName = brandMatch?.[1] ? stripHtmlTags(brandMatch[1]) : '';

    const districtGeo = findDistrictRecord(opts.cityCode, undefined, district);
    const tags: string[] = [];
    if (brandName) tags.push(brandName.replace(/\(股\)公司$/, ''));
    if (updatedText) tags.push(updatedText);

    results.push({
      portalId: 'housefun',
      portalName: '好房網',
      externalId: `hf-${houseId}`,
      title,
      url: `https://buy.housefun.com.tw/buy/house/${houseId}`,
      communityName: '',
      builderName: null,
      city: opts.cityName,
      district,
      address: cleanAddress || fullAddress || district,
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
      latitude: hasExactCoords ? rawLat : (districtGeo?.lat ?? opts.defaultLat),
      longitude: hasExactCoords ? rawLng : (districtGeo?.lng ?? opts.defaultLng),
      coordinateQuality: hasExactCoords ? 'exact' : 'district',
      coverImage: coverImage.startsWith('http') ? coverImage : '',
      updatedText,
      tags,
    });
  }

  return results;
}
