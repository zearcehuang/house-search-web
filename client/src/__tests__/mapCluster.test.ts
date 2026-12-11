import { describe, expect, it } from 'vitest';
import type { Listing } from '../types/housing';
import { clusterListings } from '../utils/mapCluster';

function makeListing(id: string, lat: number, lng: number, price: number): Listing {
  return {
    id,
    title: `物件 ${id}`,
    communityId: '',
    communityName: '',
    builderName: null,
    builderMatch: null,
    city: '新北市',
    district: '新莊區',
    postCode: '242',
    subareaName: '',
    road: '中正路',
    totalPrice: price,
    unitPrice: 50,
    unitPriceNote: '',
    totalPing: 35,
    landPing: null,
    rooms: 3,
    livingRooms: 2,
    bathrooms: 2,
    floor: 5,
    totalFloor: 12,
    houseAge: 10,
    buildingCategory: 0,
    direction: '',
    hasParking: true,
    latitude: lat,
    longitude: lng,
    coordinateQuality: 'exact',
    agencyName: '好房網',
    sourceUrl: 'https://example.com',
    brokerLinks: [],
    coverImage: '',
    images: [],
    tags: [],
  };
}

describe('clusterListings (Web Mercator map marker clustering)', () => {
  it('clusters closely spaced markers at city/district zoom and preserves highlighted state', () => {
    const listings = [
      makeListing('a', 25.0438, 121.4514, 1800),
      makeListing('b', 25.0441, 121.4518, 1550),
      makeListing('far', 24.1618, 120.665, 2200),
    ];

    const clustered = clusterListings(listings, 13, 'b');
    expect(clustered).toHaveLength(2);

    const group = clustered.find((c) => c.isCluster);
    expect(group).toBeDefined();
    expect(group?.count).toBe(2);
    expect(group?.minPrice).toBe(1550);
    expect(group?.containsHighlighted).toBe(true);
  });

  it('unpacks all markers individually at street-level zoom (>= 17)', () => {
    const listings = [
      makeListing('a', 25.0438, 121.4514, 1800),
      makeListing('b', 25.0439, 121.4515, 1550),
    ];

    const expanded = clusterListings(listings, 17, null);
    expect(expanded).toHaveLength(2);
    expect(expanded.every((c) => !c.isCluster)).toBe(true);
  });
});
