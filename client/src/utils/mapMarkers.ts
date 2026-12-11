import L from 'leaflet';
import type { CommunityMapItem, Listing } from '../types/housing';
import { getBuilderTierMeta } from './formatters';
import type { ListingMarkerCluster } from './mapCluster';

export function createPriceIcon(listing: Listing, highlighted: boolean): L.DivIcon {
  const tierClass = listing.builderMatch
    ? `tier-${listing.builderMatch.tier.replace('tier', '')}`
    : '';
  const tierPrefix = listing.builderMatch
    ? `<span>${getBuilderTierMeta(listing.builderMatch.tier).shortLabel}</span>`
    : '';
  const priceLabel = listing.totalPrice > 0 ? `${listing.totalPrice.toLocaleString('zh-TW')}萬` : '洽詢';

  return L.divIcon({
    className: 'custom-price-marker',
    html: `<div class="price-pill ${tierClass} ${highlighted ? 'highlighted' : ''}">${tierPrefix}<span>${priceLabel}</span></div>`,
    iconSize: [0, 0],
    iconAnchor: [36, 14],
  });
}

export function createClusterIcon(cluster: ListingMarkerCluster): L.DivIcon {
  const priceHtml =
    cluster.minPrice > 0
      ? `<span class="cluster-price">${cluster.minPrice.toLocaleString('zh-TW')}萬起</span>`
      : '';
  return L.divIcon({
    className: 'custom-price-marker',
    html: `<div class="cluster-pill ${cluster.containsHighlighted ? 'highlighted' : ''}"><span>${cluster.count}間</span>${priceHtml}</div>`,
    iconSize: [0, 0],
    iconAnchor: [48, 16],
  });
}

export function createCommunityIcon(community: CommunityMapItem): L.DivIcon {
  const shortName = community.name.length > 8 ? `${community.name.slice(0, 8)}…` : community.name;
  return L.divIcon({
    className: 'custom-price-marker',
    html: `<div class="community-pill"><span>${shortName}</span><span class="count-badge">${community.salesCount}戶</span></div>`,
    iconSize: [0, 0],
    iconAnchor: [45, 14],
  });
}

export function aggregateCommunities(listings: readonly Listing[]): CommunityMapItem[] {
  const grouped = new Map<string, Listing[]>();
  for (const item of listings) {
    const label = item.communityName.trim() || item.road.trim() || `${item.district}待售物件`;
    const key = `${item.city}|${item.district}|${label}`;
    const bucket = grouped.get(key) ?? [];
    bucket.push(item);
    grouped.set(key, bucket);
  }

  const results: CommunityMapItem[] = [];
  for (const [key, items] of grouped.entries()) {
    const first = items[0];
    const name = first.communityName.trim() || first.road.trim() || `${first.district}待售物件`;
    const avgLat = items.reduce((sum, l) => sum + l.latitude, 0) / items.length;
    const avgLng = items.reduce((sum, l) => sum + l.longitude, 0) / items.length;
    const validPrices = items.map((l) => l.totalPrice).filter((p) => p > 0);
    const validUnitPrices = items
      .map((l) => l.unitPrice)
      .filter((u): u is number => u !== null && u > 0);
    const avgUnitPrice =
      validUnitPrices.length > 0
        ? Number((validUnitPrices.reduce((s, v) => s + v, 0) / validUnitPrices.length).toFixed(1))
        : null;

    results.push({
      oid: key,
      name,
      city: first.city,
      area: first.district,
      address: first.road || `${first.city}${first.district}`,
      latitude: avgLat,
      longitude: avgLng,
      coordinateQuality: items.some((i) => i.coordinateQuality === 'exact') ? 'exact' : 'district',
      houseAge: first.houseAge,
      salesCount: items.length,
      minPrice: validPrices.length > 0 ? Math.min(...validPrices) : 0,
      avgUnitPrice,
      builderMatch: items.find((i) => i.builderMatch !== null)?.builderMatch ?? null,
    });
  }

  return results;
}
