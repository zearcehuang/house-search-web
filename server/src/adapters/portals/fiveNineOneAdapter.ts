import { findDistrictRecord } from '../../data/taiwanLocations.js';
import type { ParkingStatus, PortalListingRaw } from '../../types/portalDto.js';
import {
  decodeUnicodeEscapes,
  fetchPortalHtml,
  inferBuildingCategory,
  parseLayoutText,
  resolveCityInfo,
  resolveDistrictInfo,
  type IPortalAdapter,
  type PortalFetchOutcome,
  type PortalScanQuery,
} from './portalAdapter.js';

interface Nuxt2Payload {
  readonly body: string;
  readonly env: ReadonlyMap<string, unknown>;
}

const FIVE_NINE_ONE_PAGE_SIZE = 30;
const FIVE_NINE_ONE_TIMEOUT_MS = 7000;

/**
 * 591 售屋網 Adapter: decodes Nuxt 2 IIFE payload safely without eval() and supports firstRow pagination.
 */
export class FiveNineOneAdapter implements IPortalAdapter {
  readonly meta = {
    id: '591' as const,
    name: '591 售屋網',
    shortName: '591',
    domain: 'sale.591.com.tw',
    supportsLiveSsr: true,
    pageSize: FIVE_NINE_ONE_PAGE_SIZE,
  };

  buildSearchUrl(query: PortalScanQuery, page = 1): string {
    const city = resolveCityInfo(query.cityCode);
    const district = resolveDistrictInfo(query.cityCode, query.postCode, query.districtName);
    const params = new URLSearchParams({
      shType: 'list',
      regionid: city.region591,
      order: 'posttime_desc',
    });

    if (district?.section591) {
      params.set('section', district.section591);
    }
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      params.set('price', `${query.minPrice ?? 0}_${query.maxPrice ?? ''}`);
    }
    if (query.minPing !== undefined || query.maxPing !== undefined) {
      params.set('area', `${query.minPing ?? 0}_${query.maxPing ?? ''}`);
    }
    if (query.rooms.length > 0) {
      params.set('pattern', query.rooms.join(','));
    }
    if (query.hasParking) {
      params.set('other', 'carport');
    }
    if (page > 1) {
      params.set('firstRow', String((page - 1) * FIVE_NINE_ONE_PAGE_SIZE));
    }

    return `https://sale.591.com.tw/?${params.toString()}`;
  }

  buildCacheKey(query: PortalScanQuery, page: number): string {
    return JSON.stringify({
      id: this.meta.id,
      cityCode: query.cityCode,
      postCode: query.postCode ?? '',
      rooms: [...query.rooms].sort((a, b) => a - b),
      hasParking: query.hasParking,
      minPrice: query.minPrice ?? '',
      maxPrice: query.maxPrice ?? '',
      minPing: query.minPing ?? '',
      maxPing: query.maxPing ?? '',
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
        FIVE_NINE_ONE_TIMEOUT_MS,
        signal
      );
      if (isCloudflareBlock) {
        return {
          id: this.meta.id,
          name: this.meta.name,
          status: 'blocked',
          items: [],
          searchUrl: displayUrl,
          message: `591 回應 HTTP ${status}（防護限制），請點擊直連前往預填搜尋頁`,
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
          message: `591 回應 HTTP ${status}`,
          durationMs: Date.now() - started,
          page,
          hasMore: false,
        };
      }

      const estimatedTotal = extract591TotalCount(html);
      const items = parse591SsrHtml(html, {
        cityCode: query.cityCode,
        cityName: city.name,
        region591: Number(city.region591),
        expectedSectionName: district?.name,
        defaultLat: district?.lat ?? city.lat,
        defaultLng: district?.lng ?? city.lng,
        upstreamParkingFiltered: query.hasParking,
      });

      const hasMore =
        estimatedTotal !== undefined
          ? page * FIVE_NINE_ONE_PAGE_SIZE < estimatedTotal
          : items.length >= 25;

      return {
        id: this.meta.id,
        name: this.meta.name,
        status: items.length > 0 ? 'live' : 'csr-only',
        items,
        searchUrl: displayUrl,
        message:
          items.length > 0
            ? `已即時擷取 ${items.length} 筆 591 公開物件`
            : '此條件目前 591 查無公開物件，可放寬條件或直連檢視',
        durationMs: Date.now() - started,
        page,
        hasMore,
        estimatedTotal,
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

function extract591TotalCount(html: string): number | undefined {
  const match = html.match(/Total\s*:\s*["']?([\d,]+)["']?/);
  if (!match?.[1]) return undefined;
  const parsed = Number(match[1].replace(/,/g, ''));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

/**
 * Safely parses `window.__NUXT__=(function(a,b,...){...}(arg0,arg1,...))` parameter map via JSON.parse.
 * Never executes arbitrary JavaScript.
 */
function extractNuxt2Payload(html: string): Nuxt2Payload | null {
  const marker = 'window.__NUXT__=(function(';
  const start = html.indexOf(marker);
  if (start < 0) return null;
  const endScript = html.indexOf('</script>', start);
  if (endScript < 0) return null;

  const code = html.slice(start, endScript).trim().replace(/;$/, '');
  const paramEnd = code.indexOf('){');
  const invokeIdx = code.lastIndexOf('}(');
  const closeIdx = code.lastIndexOf('))');
  if (paramEnd < 0 || invokeIdx <= paramEnd || closeIdx <= invokeIdx) return null;

  const params = code.slice(marker.length, paramEnd).split(',');
  const body = code.slice(paramEnd + 2, invokeIdx);
  const rawArgs = code.slice(invokeIdx + 2, closeIdx);

  try {
    const values = JSON.parse(`[${rawArgs.replace(/\bvoid 0\b/g, 'null')}]`) as unknown[];
    const env = new Map<string, unknown>();
    for (let i = 0; i < params.length; i += 1) {
      env.set(params[i], values[i]);
    }
    return { body, env };
  } catch {
    return { body, env: new Map() };
  }
}

function resolveNuxtToken(raw: string | undefined, env: ReadonlyMap<string, unknown>): unknown {
  if (!raw) return null;
  const token = raw.trim();
  if (token.startsWith('"') && token.endsWith('"')) {
    try {
      return decodeUnicodeEscapes(JSON.parse(token) as string);
    } catch {
      return decodeUnicodeEscapes(token.slice(1, -1));
    }
  }
  if (/^-?\d+(?:\.\d+)?$/.test(token)) return Number(token);
  if (token === 'true') return true;
  if (token === 'false') return false;
  if (token === 'null') return null;
  if (env.has(token)) {
    const val = env.get(token);
    return typeof val === 'string' ? decodeUnicodeEscapes(val) : val;
  }
  return null;
}

function extractField(block: string, key: string, env: ReadonlyMap<string, unknown>): unknown {
  const regex = new RegExp(`(?:^|[,{])${key}:("(?:[^"\\\\]|\\\\.)*"|[a-zA-Z0-9_$.-]+)`);
  const match = block.match(regex);
  return resolveNuxtToken(match?.[1], env);
}

function asStr(val: unknown): string {
  return typeof val === 'string' ? val.trim() : '';
}

function asNum(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim()) {
    const cleaned = val.replace(/,/g, '');
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

interface Parse591Options {
  readonly cityCode: string;
  readonly cityName: string;
  readonly region591: number;
  readonly expectedSectionName?: string;
  readonly defaultLat: number;
  readonly defaultLng: number;
  readonly upstreamParkingFiltered: boolean;
}

export function parse591SsrHtml(html: string, opts: Parse591Options): PortalListingRaw[] {
  const nuxt = extractNuxt2Payload(html);
  const env = nuxt?.env ?? new Map<string, unknown>();
  const sourceBody = nuxt?.body ?? html;

  // 591 SSR contains a Taipei recommended sidebar in earlier `items:[{houseid:...}]` arrays;
  // the final `items:[{...houseid:` array holds the actual filtered search results.
  const arrayMatches = [...sourceBody.matchAll(/items:\[\{[^}]{0,180}houseid:/g)];
  const searchChunk =
    arrayMatches.length > 0
      ? sourceBody.slice(arrayMatches[arrayMatches.length - 1].index)
      : sourceBody;

  const results: PortalListingRaw[] = [];
  const seenIds = new Set<string>();
  const houseIdRegex = /houseid:(\d+),/g;

  let match: RegExpExecArray | null;
  while ((match = houseIdRegex.exec(searchChunk)) !== null) {
    const houseId = match[1];
    if (seenIds.has(houseId)) continue;

    // 6-digit IDs in 591 sale SSR are new-build showcase ads, while resale listings use 7-9 digit IDs.
    const blockStart = Math.max(0, match.index - 40);
    const block = searchChunk.slice(blockStart, match.index + 1600);
    if (block.includes('is_pro_advertisement')) continue;

    const regionId = asNum(extractField(block, 'region_id', env));
    const regionName = asStr(extractField(block, 'region_name', env));
    if (regionId !== null && regionId !== opts.region591) continue;
    if (regionName && regionName.replace('臺', '台') !== opts.cityName.replace('臺', '台')) {
      continue;
    }

    const title = asStr(extractField(block, 'title', env));
    const price = asNum(extractField(block, 'price', env));
    if (!title || price === null || price <= 0) continue;

    seenIds.add(houseId);

    const district =
      asStr(extractField(block, 'section_name', env)) || opts.expectedSectionName || '';
    const address = asStr(extractField(block, 'address', env));
    const communityName = asStr(extractField(block, 'community_name', env));
    const roomStr = asStr(extractField(block, 'room', env));
    const floorStr = asStr(extractField(block, 'floor', env));
    const photoUrl = asStr(extractField(block, 'photo_url', env));
    const refreshTime = asStr(extractField(block, 'refreshtime', env));
    const unitPriceVal = asNum(extractField(block, 'unitprice', env));
    const shapeName = asStr(extractField(block, 'shape_name', env));
    const area = asNum(extractField(block, 'area', env)) ?? 0;
    const houseAge = asNum(extractField(block, 'houseage', env));
    const carportRaw = extractField(block, 'has_carport', env);

    const layout = parseLayoutText(roomStr);
    const floorMatch = floorStr.match(/(\d+)F?\s*\/\s*(\d+)F?/);
    const floor = floorMatch ? Number(floorMatch[1]) : null;
    const totalFloor = floorMatch ? Number(floorMatch[2]) : null;
    const unitPrice =
      unitPriceVal !== null && unitPriceVal > 0
        ? unitPriceVal
        : area > 0
          ? Number((price / area).toFixed(1))
          : null;

    const districtGeo = findDistrictRecord(opts.cityCode, undefined, district);

    const explicitNoParking =
      title.includes('無車位') || title.includes('不含車位') || title.includes('沒有車位');
    const explicitHasParking =
      carportRaw === 1 ||
      carportRaw === true ||
      carportRaw === '1' ||
      title.includes('車位') ||
      title.includes('平車') ||
      title.includes('坡平') ||
      title.includes('雙車') ||
      title.includes('含車') ||
      title.includes('機械車') ||
      title.includes('房車');

    let parkingStatus: ParkingStatus;
    if (explicitNoParking) {
      parkingStatus = 'no';
    } else if (explicitHasParking || opts.upstreamParkingFiltered) {
      // Trust upstream `other=carport` filter from 591 even when title omits parking keywords.
      parkingStatus = 'yes';
    } else if (carportRaw === 0 || carportRaw === false || carportRaw === '0') {
      parkingStatus = 'no';
    } else {
      parkingStatus = 'unknown';
    }

    const tags: string[] = [];
    if (refreshTime) tags.push(refreshTime);
    if (shapeName) tags.push(shapeName);

    results.push({
      portalId: '591',
      portalName: '591 售屋網',
      externalId: `591-${houseId}`,
      title,
      url: `https://sale.591.com.tw/home/house/detail/2/${houseId}.html`,
      communityName,
      builderName: null,
      city: opts.cityName,
      district,
      address: address || district,
      totalPrice: price,
      unitPrice,
      totalPing: area,
      rooms: layout.rooms,
      livingRooms: layout.livingRooms,
      bathrooms: layout.bathrooms,
      floor,
      totalFloor,
      houseAge,
      buildingCategory: inferBuildingCategory(`${shapeName} ${title}`),
      categoryLabel: shapeName || '住宅',
      hasParking: parkingStatus === 'yes',
      parkingStatus,
      latitude: districtGeo?.lat ?? opts.defaultLat,
      longitude: districtGeo?.lng ?? opts.defaultLng,
      coordinateQuality: 'district',
      coverImage: photoUrl.startsWith('http') ? photoUrl : '',
      updatedText: refreshTime || '近期更新',
      tags,
    });

    if (results.length >= 35) break;
  }

  return results;
}
