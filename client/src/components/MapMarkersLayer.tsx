import { Marker, Popup } from 'react-leaflet';
import type { CommunityMapItem, Listing, MapLayerMode } from '../types/housing';
import { formatPrice, formatUnitPrice, getBuilderTierMeta } from '../utils/formatters';
import type { ListingMarkerCluster } from '../utils/mapCluster';
import {
  createClusterIcon,
  createCommunityIcon,
  createPriceIcon,
} from '../utils/mapMarkers';

interface MapMarkersLayerProps {
  readonly layerMode: MapLayerMode;
  readonly clusters: readonly ListingMarkerCluster[];
  readonly communities: readonly CommunityMapItem[];
  readonly highlightedId: string | null;
  readonly onExpandCluster: (cluster: ListingMarkerCluster) => void;
  readonly onHoverListing: (id: string | null) => void;
  readonly onFocusListingInList: (id: string) => void;
  readonly onSelectListing: (listing: Listing) => void;
}

export function MapMarkersLayer({
  layerMode,
  clusters,
  communities,
  highlightedId,
  onExpandCluster,
  onHoverListing,
  onFocusListingInList,
  onSelectListing,
}: MapMarkersLayerProps) {
  if (layerMode === 'communities') {
    return (
      <>
        {communities.map((comm) => (
          <Marker
            key={comm.oid}
            position={[comm.latitude, comm.longitude]}
            icon={createCommunityIcon(comm)}
          >
            <Popup>
              <div className="w-56 space-y-1 text-xs">
                <div className="text-sm font-bold text-slate-900">{comm.name}</div>
                <div className="text-slate-500">{comm.address}</div>
                <div className="grid grid-cols-2 gap-1 pt-1">
                  <div>掃描戶數：{comm.salesCount} 戶</div>
                  <div>屋齡：{comm.houseAge ?? '--'} 年</div>
                  <div>最低總價：{formatPrice(comm.minPrice)}</div>
                  <div>平均單價：{comm.avgUnitPrice ? `${comm.avgUnitPrice} 萬/坪` : '--'}</div>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </>
    );
  }

  return (
    <>
      {clusters.map((cluster) =>
        cluster.isCluster ? (
          <Marker
            key={cluster.id}
            position={[cluster.latitude, cluster.longitude]}
            icon={createClusterIcon(cluster)}
            eventHandlers={{ click: () => onExpandCluster(cluster) }}
          />
        ) : (
          <Marker
            key={cluster.items[0].id}
            position={[cluster.latitude, cluster.longitude]}
            icon={createPriceIcon(cluster.items[0], highlightedId === cluster.items[0].id)}
            eventHandlers={{
              mouseover: () => onHoverListing(cluster.items[0].id),
              mouseout: () => onHoverListing(null),
              click: () => onFocusListingInList(cluster.items[0].id),
            }}
          >
            <Popup>
              <div className="w-56 space-y-1 text-xs">
                <div className="font-bold text-slate-900">{cluster.items[0].title}</div>
                {cluster.items[0].builderMatch && (
                  <div className="font-semibold text-indigo-700">
                    {getBuilderTierMeta(cluster.items[0].builderMatch.tier).shortLabel}{' '}
                    {cluster.items[0].builderMatch.groupName}
                    {cluster.items[0].builderMatch.isSubsidiary
                      ? `（${cluster.items[0].builderMatch.matchedEntity}）`
                      : ''}
                  </div>
                )}
                <div className="font-bold text-rose-600">
                  {formatPrice(cluster.items[0].totalPrice)} ·{' '}
                  {formatUnitPrice(cluster.items[0].unitPrice)}
                </div>
                <div className="text-[11px] text-slate-500">
                  來源：{cluster.items[0].agencyName}
                  {cluster.items[0].coordinateQuality === 'district' ? '（行政區約略定位）' : ''}
                </div>
                <button
                  type="button"
                  onClick={() => onSelectListing(cluster.items[0])}
                  className="mt-1 w-full rounded-md bg-indigo-600 py-1 text-center font-semibold text-white"
                >
                  查看詳情
                </button>
              </div>
            </Popup>
          </Marker>
        )
      )}
    </>
  );
}
