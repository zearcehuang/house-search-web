import { findDistrictRecord } from '../../data/taiwanLocations.js';
import type { ParkingStatus, PortalListingRaw } from '../../types/portalDto.js';
import {
  fetchPortalHtml,
  inferBuildingCategory,
  parseLayoutText,
  resolveCityInfo,
  resolveDistrictInfo,
  type IPortalAdapter,
  type PortalFetchOutcome,
  type PortalScanQuery,
} from './portalAdapter.js';

const HBH_TIMEOUT_MS = 6500;

/**
 * 住商不動產 Adapter: parses public Nuxt 3 __NUXT_DATA__ devalue payload from hbhousing.com.tw.
 */
export class HbhousingAdapter implements IPortalAdapter {
  readonly meta = {
    id: 'hbhousing' as const,
    name: '住商不動產',
    shortName: '住商',
    domain: 'www.hbhousing.com.tw',
    supportsLiveSsr: true,
  };

  buildSearchUrl(query: PortalScanQuery): string {
    const city = resolveCityInfo(query.cityCode);
    const district = resolveDistrictInfo(query.cityCode, query.postCode, query.districtName);
    const regionSegment = district
      ? `${encodeURIComponent(city.name)}/${encodeURIComponent(district.name)}`
      : encodeURIComponent(city.name);
    return `https://www.hbhousing.com.tw/BuyHouse/${regionSegment}/`;
  }

  async fetchLive(query: PortalScanQuery): Promise<PortalFetchOutcome> {
    const started = Date.now();
    const searchUrl = this.buildSearchUrl(query);
    const city = resolveCityInfo(query.cityCode);
    const district = resolveDistrictInfo(query.cityCode, query.postCode, query.districtName);

    try {
      const { status, html, isCloudflareBlock } = await fetchPortalHtml(searchUrl, HBH_TIMEOUT_MS);
      if (isCloudflareBlock) {
        return {
          id: this.meta.id,
          name: this.meta.name,
          status: 'blocked',
          items: [],
          searchUrl,
          message: `住商不動產回應 HTTP ${status}（防護限制），請點擊直連搜尋`,
          durationMs: Date.now() - started,
        };
      }

      let items: PortalListingRaw[] = [];
      if (status === 200) {
        items = parseHbhousingNuxtHtml(
          html,
          query.cityCode,
          city.name,
          district?.lat ?? city.lat,
          district?.lng ?? city.lng
        );
      }

      // If district URL returned empty or non-200, try city-level URL once and filter by district.
      if (items.length === 0 && district) {
        const cityUrl = `https://www.hbhousing.com.tw/BuyHouse/${encodeURIComponent(city.name)}/`;
        const fallbackRes = await fetchPortalHtml(cityUrl, HBH_TIMEOUT_MS);
        if (fallbackRes.status === 200 && !fallbackRes.isCloudflareBlock) {
          const cityItems = parseHbhousingNuxtHtml(
            fallbackRes.html,
            query.cityCode,
            city.name,
            district.lat,
            district.lng
          );
          items = cityItems.filter(
            (i) => !i.district || i.district === district.name || i.address.includes(district.name)
          );
        }
      }

      if (status !== 200 && items.length === 0) {
        return {
          id: this.meta.id,
          name: this.meta.name,
          status: 'error',
          items: [],
          searchUrl,
          message: `住商不動產回應 HTTP ${status}`,
          durationMs: Date.now() - started,
        };
      }

      return {
        id: this.meta.id,
        name: this.meta.name,
        status: items.length > 0 ? 'live' : 'csr-only',
        items,
        searchUrl,
        message:
          items.length > 0
            ? `已即時擷取 ${items.length} 筆住商公開物件`
            : '此區域目前住商列表無公開物件，可點擊直連瀏覽',
        durationMs: Date.now() - started,
      };
    } catch (error) {
      return {
        id: this.meta.id,
        name: this.meta.name,
        status: 'error',
        items: [],
        searchUrl,
        message: error instanceof Error ? error.message : '連線逾時',
        durationMs: Date.now() - started,
      };
    }
  }
}

function hydrateDevalueIndex(pool: readonly unknown[], index: unknown, depth = 0): unknown {
  if (depth > 6 || typeof index !== 'number' || !Number.isInteger(index)) return index;
  if (index < 0 || index >= pool.length) return undefined;

  const slot = pool[index];
  if (slot === null || typeof slot !== 'object') {
    return slot;
  }

  if (Array.isArray(slot)) {
    if (
      slot.length === 2 &&
      typeof slot[0] === 'string' &&
      (slot[0] === 'ShallowReactive' || slot[0] === 'Reactive' || slot[0] === 'Ref')
    ) {
      return hydrateDevalueIndex(pool, slot[1], depth + 1);
    }
    return slot.map((childIdx) => hydrateDevalueIndex(pool, childIdx, depth + 1));
  }

  const out: Record<string, unknown> = {};
  for (const [k, vIdx] of Object.entries(slot as Record<string, unknown>)) {
    out[k] = hydrateDevalueIndex(pool, vIdx, depth + 1);
  }
  return out;
}

function asString(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

function asNumber(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim()) {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function parseHbhousingNuxtHtml(
  html: string,
  cityCode: string,
  cityName: string,
  defaultLat: number,
  defaultLng: number
): PortalListingRaw[] {
  const match = html.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!match?.[1]) return [];

  let pool: unknown[];
  try {
    const parsed = JSON.parse(match[1]) as unknown;
    if (!Array.isArray(parsed)) return [];
    pool = parsed;
  } catch {
    return [];
  }

  const container = pool.find(
    (entry) =>
      entry !== null &&
      typeof entry === 'object' &&
      !Array.isArray(entry) &&
      'buyHouseListDatas' in (entry as Record<string, unknown>)
  ) as Record<string, unknown> | undefined;

  if (!container) return [];

  const resolvedList = hydrateDevalueIndex(pool, container.buyHouseListDatas);
  if (!Array.isArray(resolvedList)) return [];

  const results: PortalListingRaw[] = [];
  for (const raw of resolvedList) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;

    const sn = asString(item.sn);
    const title = asString(item.objName) || asString(item.title);
    const price = asNumber(item.salePrice) ?? asNumber(item.price) ?? 0;
    if (!title || price <= 0) continue;

    const ping = asNumber(item.area) ?? asNumber(item.ping) ?? 0;
    const doorplate = asString(item.doorplate) || asString(item.address);
    const districtMatch = doorplate.match(/^([^\s區鄉鎮市]{1,4}[區鄉鎮市])/);
    const district = districtMatch?.[1] || '';

    const specialText = asString(item.special);
    const parsedLayout = parseLayoutText(specialText);
    const rooms = asNumber(item.room) ?? parsedLayout.rooms;
    const livingRooms = asNumber(item.hall) ?? parsedLayout.livingRooms;
    const bathrooms = asNumber(item.bath) ?? parsedLayout.bathrooms;

    const floor = asNumber(item.floor);
    const totalFloor = asNumber(item.floorTotal);
    const houseAge = asNumber(item.age);

    const rawLat = asNumber(item.lat);
    const rawLng = asNumber(item.lon);
    const hasExactCoords = rawLat !== null && rawLng !== null && rawLat > 20 && rawLng > 118;
    const districtGeo = findDistrictRecord(cityCode, undefined, district);

    const communityName = asString(item.community);
    const styleLabel = asString(item.style) || asString(item.type);
    const categoryText = asString(item.category);
    const parkingText = asString(item.parking);
    const photo1 = asString(item.photo1);
    const mrtTag = asString(item.mrt);

    const unitPrice = ping > 0 ? Number((price / ping).toFixed(1)) : null;

    const explicitNo =
      parkingText === '無' ||
      parkingText === '無車位' ||
      title.includes('無車位') ||
      title.includes('不含車位');
    const explicitYes =
      (Boolean(parkingText) && !explicitNo) ||
      title.includes('車位') ||
      title.includes('平車') ||
      title.includes('坡平') ||
      title.includes('雙車') ||
      title.includes('含車') ||
      specialText.includes('車位');

    const parkingStatus: ParkingStatus = explicitNo ? 'no' : explicitYes ? 'yes' : 'unknown';

    const tags: string[] = [];
    if (mrtTag) tags.push(mrtTag);
    if (styleLabel) tags.push(styleLabel);

    results.push({
      portalId: 'hbhousing',
      portalName: '住商不動產',
      externalId: sn ? `hbh-${sn}` : `hbh-${results.length + 1}`,
      title,
      url: sn
        ? `https://www.hbhousing.com.tw/detail/?sn=${encodeURIComponent(sn)}`
        : 'https://www.hbhousing.com.tw/BuyHouse/',
      communityName,
      builderName: null,
      city: cityName,
      district,
      address: doorplate || district,
      totalPrice: price,
      unitPrice,
      totalPing: ping,
      rooms,
      livingRooms,
      bathrooms,
      floor,
      totalFloor,
      houseAge,
      buildingCategory: inferBuildingCategory(`${styleLabel} ${categoryText} ${title}`),
      categoryLabel: `${styleLabel} ${categoryText}`.trim() || '住宅',
      hasParking: parkingStatus === 'yes',
      parkingStatus,
      latitude: hasExactCoords ? rawLat : (districtGeo?.lat ?? defaultLat),
      longitude: hasExactCoords ? rawLng : (districtGeo?.lng ?? defaultLng),
      coordinateQuality: hasExactCoords ? 'exact' : 'district',
      coverImage: photo1.startsWith('http') ? photo1 : '',
      updatedText: '住商即時公開',
      tags,
    });
  }

  return results;
}
