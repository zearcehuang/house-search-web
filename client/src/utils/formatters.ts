import type { BuilderTier, Listing } from '../types/housing';

export const CITY_MAP_CENTERS: Readonly<Record<string, { center: readonly [number, number]; zoom: number }>> = {
  A: { center: [25.033, 121.5654], zoom: 13 },
  C: { center: [25.1276, 121.7392], zoom: 13 },
  F: { center: [25.0438, 121.4514], zoom: 14 },
  H: { center: [24.9936, 121.301], zoom: 12 },
  O: { center: [24.8066, 120.9686], zoom: 13 },
  J: { center: [24.8269, 121.0129], zoom: 12 },
  K: { center: [24.6865, 120.892], zoom: 12 },
  B: { center: [24.1618, 120.665], zoom: 12 },
  N: { center: [24.0518, 120.541], zoom: 12 },
  M: { center: [23.961, 120.686], zoom: 12 },
  P: { center: [23.7092, 120.5434], zoom: 12 },
  I: { center: [23.48, 120.4491], zoom: 13 },
  Q: { center: [23.4589, 120.3266], zoom: 12 },
  D: { center: [22.9997, 120.227], zoom: 12 },
  E: { center: [22.639, 120.3025], zoom: 12 },
  T: { center: [22.6714, 120.4879], zoom: 12 },
  G: { center: [24.757, 121.753], zoom: 12 },
  U: { center: [23.9872, 121.6016], zoom: 12 },
  V: { center: [22.7583, 121.1444], zoom: 12 },
};

export function formatPrice(priceWan: number): string {
  if (!Number.isFinite(priceWan) || priceWan <= 0) return '--';
  return `${priceWan.toLocaleString('zh-TW')} 萬`;
}

export function formatUnitPrice(unitPrice: number | null): string {
  if (unitPrice === null || !Number.isFinite(unitPrice) || unitPrice <= 0) return '單價未提供';
  return `${unitPrice.toFixed(1)} 萬/坪`;
}

export function formatPing(ping: number | null): string {
  if (ping === null || !Number.isFinite(ping) || ping <= 0) return '--';
  return `${ping.toFixed(2)} 坪`;
}

export function formatFloor(floor: number | null, totalFloor: number | null): string {
  if (floor === null && totalFloor === null) return '--';
  if (floor !== null && totalFloor !== null) return `${floor}F / ${totalFloor}F`;
  if (floor !== null) return `${floor}F`;
  return `共 ${totalFloor}F`;
}

export function formatLayout(listing: Pick<Listing, 'rooms' | 'livingRooms' | 'bathrooms'>): string {
  const parts: string[] = [];
  if (listing.rooms !== null && listing.rooms > 0) parts.push(`${listing.rooms}房`);
  if (listing.livingRooms !== null && listing.livingRooms > 0) parts.push(`${listing.livingRooms}廳`);
  if (listing.bathrooms !== null && listing.bathrooms > 0) parts.push(`${listing.bathrooms}衛`);
  return parts.length > 0 ? parts.join('') : '格局未標示';
}

export function formatHouseAge(age: number | null): string {
  if (age === null || !Number.isFinite(age)) return '屋齡未知';
  if (age <= 0) return '預售/新成屋';
  return `${Number(age.toFixed(1))} 年`;
}

export function formatBuildingType(category: number): string {
  switch (category) {
    case 0:
      return '大樓/華廈';
    case 1:
      return '套房';
    case 2:
      return '商辦/廠辦';
    case 3:
      return '透天厝';
    case 4:
      return '公寓';
    default:
      return '其他住宅';
  }
}

export function formatDirection(code: string): string {
  const map: Record<string, string> = {
    N: '坐南朝北',
    S: '坐北朝南',
    E: '坐西朝東',
    W: '坐東朝西',
    NE: '朝東北',
    NW: '朝西北',
    SE: '朝東南',
    SW: '朝西南',
  };
  return map[code.toUpperCase()] ?? (code || '--');
}

export function getBuilderTierMeta(tier: BuilderTier): {
  readonly shortLabel: string;
  readonly fullLabel: string;
  readonly badgeClass: string;
} {
  switch (tier) {
    case 'tier0':
      return {
        shortLabel: 'T0',
        fullLabel: 'Tier 0 頂級口碑',
        badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
      };
    case 'tier1':
      return {
        shortLabel: 'T1',
        fullLabel: 'Tier 1 一線品牌',
        badgeClass: 'bg-blue-100 text-blue-900 border-blue-300',
      };
    case 'tier2':
      return {
        shortLabel: 'T2',
        fullLabel: 'Tier 2 優質中堅',
        badgeClass: 'bg-teal-100 text-teal-900 border-teal-300',
      };
  }
}
