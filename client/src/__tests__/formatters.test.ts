import { describe, expect, it } from 'vitest';
import {
  formatBuildingType,
  formatFloor,
  formatHouseAge,
  formatPrice,
  formatUnitPrice,
  getBuilderTierMeta,
} from '../utils/formatters';

describe('formatters', () => {
  it('formats prices and unit prices cleanly', () => {
    expect(formatPrice(2380)).toBe('2,380 萬');
    expect(formatPrice(0)).toBe('--');
    expect(formatUnitPrice(54.25)).toBe('54.3 萬/坪');
    expect(formatUnitPrice(null)).toBe('單價未提供');
  });

  it('formats floor, house age, and building category', () => {
    expect(formatFloor(8, 15)).toBe('8F / 15F');
    expect(formatHouseAge(0)).toBe('預售/新成屋');
    expect(formatHouseAge(12.5)).toBe('12.5 年');
    expect(formatBuildingType(0)).toBe('大樓/華廈');
    expect(formatBuildingType(4)).toBe('公寓');
  });

  it('returns correct builder tier metadata', () => {
    expect(getBuilderTierMeta('tier0').shortLabel).toBe('T0');
    expect(getBuilderTierMeta('tier1').shortLabel).toBe('T1');
    expect(getBuilderTierMeta('tier2').shortLabel).toBe('T2');
  });
});
