import { describe, expect, it } from 'vitest';
import { DEFAULT_FILTERS } from '../hooks/useSearchFilters';
import type { SubareaOption } from '../types/housing';
import type { AggregatedPortalListing } from '../types/portal';
import { filterAndSortPortalItems } from '../utils/listingFilter';

function makeItem(overrides: Partial<AggregatedPortalListing>): AggregatedPortalListing {
  return {
    id: 'item-1',
    dedupeKey: 'k1',
    normalizedAddress: '新北市新莊區中正路100號',
    title: '新莊市區捷運三房含平車',
    communityName: '幸福家園',
    builderName: null,
    builderMatch: null,
    city: '新北市',
    district: '新莊區',
    address: '中正路100號',
    totalPrice: 2000,
    minPrice: 2000,
    maxPrice: 2000,
    unitPrice: 50,
    totalPing: 40,
    rooms: 3,
    livingRooms: 2,
    bathrooms: 2,
    floor: 8,
    totalFloor: 15,
    houseAge: 10,
    buildingCategory: 0,
    hasParking: true,
    parkingStatus: 'yes',
    latitude: 25.0438,
    longitude: 121.4514,
    coordinateQuality: 'exact',
    coverImage: '',
    tags: [],
    offers: [{ portalId: '591', portalName: '591 售屋網', url: 'https://example.com', price: 2000, unitPrice: 50, updatedText: '剛剛' }],
    portalCount: 1,
    isNew: true,
    isPriceDropped: false,
    priceDropAmount: 0,
    firstSeenAt: '2026-12-11T00:00:00Z',
    lastSeenAt: '2026-12-11T00:00:00Z',
    ...overrides,
  };
}

describe('filterAndSortPortalItems (0ms client-side filter engine)', () => {
  const subareaUrban: SubareaOption = {
    id: 11051,
    name: '新莊市區生活圈',
    lat: 25.0438,
    lng: 121.4514,
    radiusKm: 2.0,
    keywords: ['中正路', '幸福'],
  };

  it('filters instantly by keyword, ping, age, subarea, and map bounds', () => {
    const items = [
      makeItem({ id: 'a', title: '新莊中正路美宅', totalPing: 32, houseAge: 8, latitude: 25.044, longitude: 121.451 }),
      makeItem({ id: 'b', title: '迴龍山坡老屋', communityName: '迴龍山莊', address: '龍安路1號', totalPing: 55, houseAge: 35, latitude: 25.021, longitude: 121.411 }),
    ];

    const byAgeAndPing = filterAndSortPortalItems(items, {
      ...DEFAULT_FILTERS,
      minPing: 25,
      maxPing: 40,
      maxAge: 15,
    });
    expect(byAgeAndPing.items.map((i) => i.id)).toEqual(['a']);

    const bySubarea = filterAndSortPortalItems(items, DEFAULT_FILTERS, {
      activeSubarea: subareaUrban,
    });
    expect(bySubarea.items.map((i) => i.id)).toEqual(['a']);

    const byBounds = filterAndSortPortalItems(items, DEFAULT_FILTERS, {
      mapBoundsOnly: true,
      mapBounds: { south: 25.04, north: 25.05, west: 121.44, east: 121.46 },
    });
    expect(byBounds.items.map((i) => i.id)).toEqual(['a']);
  });

  it('filters by builder tier and subsidiary flag', () => {
    const items = [
      makeItem({
        id: 't0-sub',
        builderMatch: {
          groupId: 'lianju',
          tier: 'tier0',
          groupName: '聯聚建設',
          matchedEntity: '理仁建設',
          isSubsidiary: true,
          matchedBy: 'community_name',
        },
      }),
      makeItem({ id: 'normal', builderMatch: null }),
    ];

    const withSub = filterAndSortPortalItems(items, {
      ...DEFAULT_FILTERS,
      builderTiers: ['tier0'],
      includeSubsidiaries: true,
    });
    expect(withSub.items.map((i) => i.id)).toEqual(['t0-sub']);

    const withoutSub = filterAndSortPortalItems(items, {
      ...DEFAULT_FILTERS,
      builderTiers: ['tier0'],
      includeSubsidiaries: false,
    });
    expect(withoutSub.items).toHaveLength(0);
  });
});
