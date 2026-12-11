import type { Listing, MapBounds } from '../types/housing';

export interface ListingMarkerCluster {
  readonly id: string;
  readonly isCluster: boolean;
  readonly latitude: number;
  readonly longitude: number;
  readonly count: number;
  readonly minPrice: number;
  readonly items: readonly Listing[];
  readonly bounds: MapBounds;
  readonly containsHighlighted: boolean;
}

const CLUSTER_DISABLE_ZOOM = 17;
const CLUSTER_RADIUS_PX = 58;

function latLngToWorldPixel(
  lat: number,
  lng: number,
  zoom: number
): { readonly x: number; readonly y: number } {
  const scale = 256 * Math.pow(2, zoom);
  const clampedLat = Math.max(-85, Math.min(85, lat));
  const sinLat = Math.sin((clampedLat * Math.PI) / 180);
  const x = ((lng + 180) / 360) * scale;
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return { x, y };
}

interface MutableBucket {
  x: number;
  y: number;
  sumLat: number;
  sumLng: number;
  south: number;
  north: number;
  west: number;
  east: number;
  minPrice: number;
  containsHighlighted: boolean;
  items: Listing[];
}

/**
 * Pixel-radius Web-Mercator spatial clustering (free of grid-boundary artifacts) so 100-500+
 * Leaflet markers stay crisp and non-overlapping at any zoom level.
 */
export function clusterListings(
  listings: readonly Listing[],
  zoom: number,
  highlightedId: string | null = null
): ListingMarkerCluster[] {
  if (listings.length === 0) return [];

  if (zoom >= CLUSTER_DISABLE_ZOOM) {
    return listings.map((item) => ({
      id: item.id,
      isCluster: false,
      latitude: item.latitude,
      longitude: item.longitude,
      count: 1,
      minPrice: item.totalPrice,
      items: [item],
      bounds: {
        south: item.latitude,
        north: item.latitude,
        west: item.longitude,
        east: item.longitude,
      },
      containsHighlighted: highlightedId === item.id,
    }));
  }

  const radiusSq = CLUSTER_RADIUS_PX * CLUSTER_RADIUS_PX;
  const buckets: MutableBucket[] = [];

  for (const item of listings) {
    const pt = latLngToWorldPixel(item.latitude, item.longitude, zoom);
    let nearest: MutableBucket | null = null;
    let bestDistSq = radiusSq;

    for (const bucket of buckets) {
      const dx = pt.x - bucket.x;
      const dy = pt.y - bucket.y;
      const distSq = dx * dx + dy * dy;
      if (distSq <= bestDistSq) {
        bestDistSq = distSq;
        nearest = bucket;
      }
    }

    if (nearest) {
      const n = nearest.items.length;
      nearest.x = (nearest.x * n + pt.x) / (n + 1);
      nearest.y = (nearest.y * n + pt.y) / (n + 1);
      nearest.sumLat += item.latitude;
      nearest.sumLng += item.longitude;
      if (item.latitude < nearest.south) nearest.south = item.latitude;
      if (item.latitude > nearest.north) nearest.north = item.latitude;
      if (item.longitude < nearest.west) nearest.west = item.longitude;
      if (item.longitude > nearest.east) nearest.east = item.longitude;
      if (item.totalPrice > 0 && item.totalPrice < nearest.minPrice) {
        nearest.minPrice = item.totalPrice;
      }
      if (highlightedId === item.id) nearest.containsHighlighted = true;
      nearest.items.push(item);
    } else {
      buckets.push({
        x: pt.x,
        y: pt.y,
        sumLat: item.latitude,
        sumLng: item.longitude,
        south: item.latitude,
        north: item.latitude,
        west: item.longitude,
        east: item.longitude,
        minPrice: item.totalPrice > 0 ? item.totalPrice : Number.POSITIVE_INFINITY,
        containsHighlighted: highlightedId === item.id,
        items: [item],
      });
    }
  }

  return buckets.map((bucket, idx) => {
    const count = bucket.items.length;
    if (count === 1) {
      const only = bucket.items[0];
      return {
        id: only.id,
        isCluster: false,
        latitude: only.latitude,
        longitude: only.longitude,
        count: 1,
        minPrice: only.totalPrice,
        items: bucket.items,
        bounds: {
          south: only.latitude,
          north: only.latitude,
          west: only.longitude,
          east: only.longitude,
        },
        containsHighlighted: bucket.containsHighlighted,
      };
    }

    return {
      id: `cluster:${zoom}:${idx}:${bucket.items[0].id}`,
      isCluster: true,
      latitude: bucket.sumLat / count,
      longitude: bucket.sumLng / count,
      count,
      minPrice: Number.isFinite(bucket.minPrice) ? bucket.minPrice : 0,
      items: bucket.items,
      bounds: {
        south: bucket.south,
        north: bucket.north,
        west: bucket.west,
        east: bucket.east,
      },
      containsHighlighted: bucket.containsHighlighted,
    };
  });
}
