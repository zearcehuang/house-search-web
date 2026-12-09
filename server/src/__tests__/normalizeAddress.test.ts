import { describe, expect, it } from 'vitest';
import {
  buildListingDedupeKey,
  isExcludedNonResidential,
  normalizeAddress,
} from '../utils/normalizeAddress.js';

describe('normalizeAddress & property filters (tw-house-ops rules)', () => {
  it('normalizes 臺->台, full-width digits, 之 subdivisions, Chinese/numeric floors, and whitespace', () => {
    expect(normalizeAddress('臺中市 西屯區 惠安巷 １８之２號 三樓')).toBe('台中市西屯區惠安巷18號3F');
    expect(normalizeAddress('新北市新莊區中華路二段15樓')).toBe('新北市新莊區中華路二段15F');
    expect(normalizeAddress('台中市北屯區敦富路九樓')).toBe('台中市北屯區敦富路9F');
  });

  it('produces identical dedupe keys for the same property across different portal formats', () => {
    const key1 = buildListingDedupeKey({
      city: '臺中市',
      district: '西屯區',
      address: '惠安巷18號19樓',
      communityName: '理仁柏舍',
      totalPing: 54.6,
      floor: 19,
      rooms: 3,
    });
    const key2 = buildListingDedupeKey({
      city: '台中市',
      district: '西屯區',
      address: '惠安巷１８之２號19F',
      communityName: '理仁柏舍',
      totalPing: 54.5,
      floor: 19,
      rooms: 3,
    });
    expect(key1).toBe(key2);
  });

  it('detects excluded non-residential listings accurately', () => {
    expect(isExcludedNonResidential('逢甲夜市黃金透天金店面', '店面')).toBe(true);
    expect(isExcludedNonResidential('新莊副都心純辦公室出租出售', '商辦')).toBe(true);
    expect(isExcludedNonResidential('理仁柏舍高樓視野三房雙平車', '大樓')).toBe(false);
  });
});
