// Taiwan address normalization & property type exclusion rules inspired by kylinfish/tw-house-ops.

const CHINESE_FLOOR_NUMS: Readonly<Record<string, number>> = {
  一: 1,
  二: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
  十: 10,
};

const DEFAULT_EXCLUDED_KEYWORDS: readonly string[] = [
  '店面',
  '金店',
  '透店',
  '店住',
  '辦公室',
  '商辦',
  '廠辦',
  '純車位',
  '平面車位出售',
  '機械車位出售',
  '工業用',
  '廠房',
  '農地',
  '建地',
  '土地出售',
  '倉庫',
];

/**
 * Normalizes Taiwan addresses for cross-platform deduplication:
 * 1. 臺 -> 台
 * 2. Full-width digits & ASCII letters -> half-width
 * 3. Strip 之 subdivisions (e.g., 1之3號 -> 1號)
 * 4. Chinese/numeric floor suffixes (三樓 / 3樓 -> 3F)
 * 5. Remove whitespace
 */
export function normalizeAddress(address: string): string {
  let s = (address ?? '').trim();
  if (!s) return '';

  s = s.replace(/臺/g, '台');
  s = s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  s = s.replace(/[Ａ-Ｚ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  s = s.replace(/[ａ-ｚ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  s = s.replace(/(\d+)之\d+/g, '$1');

  s = s.replace(/([一二三四五六七八九十]+)樓/g, (_, cn: string) => {
    const num = CHINESE_FLOOR_NUMS[cn];
    return num ? `${num}F` : `${cn}F`;
  });
  s = s.replace(/(\d+)樓/g, '$1F');
  s = s.replace(/\s+/g, '');

  return s;
}

/**
 * Builds a deterministic cross-platform deduplication key from normalized address + ping bucket + floor + rooms.
 */
export function buildListingDedupeKey(input: {
  readonly city: string;
  readonly district: string;
  readonly address: string;
  readonly communityName: string;
  readonly totalPing: number;
  readonly floor: number | null;
  readonly rooms: number | null;
}): string {
  const locationCore = normalizeAddress(
    input.communityName
      ? `${input.city}${input.district}${input.communityName}`
      : `${input.city}${input.district}${input.address}`
  );
  // Round ping to nearest 1.5 ping bucket to catch minor rounding differences across brokers.
  const pingBucket = input.totalPing > 0 ? Math.round(input.totalPing / 1.5) : 0;
  const floorPart = input.floor !== null ? `F${input.floor}` : 'FX';
  const roomPart = input.rooms !== null ? `R${input.rooms}` : 'RX';
  return `${locationCore}|${pingBucket}|${floorPart}|${roomPart}`;
}

/**
 * Checks whether a listing matches excluded non-residential property types (tw-house-ops title_filter).
 */
export function isExcludedNonResidential(title: string, categoryText = ''): boolean {
  const combined = `${title} ${categoryText}`.toLowerCase();
  return DEFAULT_EXCLUDED_KEYWORDS.some((kw) => combined.includes(kw.toLowerCase()));
}
