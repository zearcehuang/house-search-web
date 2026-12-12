import {
  Award,
  Building,
  Car,
  Columns3,
  ExternalLink,
  Heart,
  Layers,
  MapPin,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import { toStandardListing } from '../api/portalApi';
import type { Listing } from '../types/housing';
import type { AggregatedPortalListing } from '../types/portal';
import {
  formatBuildingType,
  formatFloor,
  formatHouseAge,
  formatLayout,
  formatPing,
  formatPrice,
  formatUnitPrice,
  getBuilderTierMeta,
} from '../utils/formatters';

interface PortalListingCardProps {
  readonly item: AggregatedPortalListing;
  readonly isFavorite: boolean;
  readonly isComparing: boolean;
  readonly isHighlighted?: boolean;
  readonly onHover?: (id: string | null) => void;
  readonly onSelect: (listing: Listing) => void;
  readonly onToggleFavorite: (listing: Listing) => void;
  readonly onToggleCompare: (listing: Listing) => void;
}

export function PortalListingCard({
  item,
  isFavorite,
  isComparing,
  isHighlighted = false,
  onHover,
  onSelect,
  onToggleFavorite,
  onToggleCompare,
}: PortalListingCardProps) {
  const standardListing = toStandardListing(item);
  const tierMeta = item.builderMatch ? getBuilderTierMeta(item.builderMatch.tier) : null;
  const priceSpread = item.maxPrice - item.minPrice;

  return (
    <article
      onClick={() => onSelect(standardListing)}
      onMouseEnter={() => onHover?.(item.id)}
      onMouseLeave={() => onHover?.(null)}
      className={`group flex cursor-pointer flex-col overflow-hidden rounded-2xl border bg-white transition sm:flex-row ${
        isHighlighted
          ? 'border-indigo-500 shadow-md ring-2 ring-indigo-100'
          : 'border-slate-200 hover:border-indigo-300 hover:shadow-md'
      }`}
    >
      {/* Thumbnail */}
      <div className="relative h-40 w-full shrink-0 bg-slate-100 sm:h-auto sm:w-44">
        {item.coverImage ? (
          <img
            src={item.coverImage}
            alt={item.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-slate-400">
            <Building className="h-8 w-8" />
            <span className="text-[11px]">暫無物件照片</span>
          </div>
        )}

        <div className="absolute top-2 left-2">
          <span className="rounded-md bg-slate-900/80 px-2 py-0.5 text-[11px] font-medium text-white">
            {formatBuildingType(item.buildingCategory)}
          </span>
        </div>

        <div className="absolute top-2 right-2 flex gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            aria-label={isComparing ? '移出比較清單' : '加入比較清單'}
            onClick={() => onToggleCompare(standardListing)}
            className={`rounded-full p-1.5 shadow-sm transition ${
              isComparing
                ? 'bg-indigo-600 text-white'
                : 'bg-white/90 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'
            }`}
          >
            <Columns3 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label={isFavorite ? '取消收藏' : '加入收藏'}
            onClick={() => onToggleFavorite(standardListing)}
            className={`rounded-full p-1.5 shadow-sm transition ${
              isFavorite
                ? 'bg-rose-500 text-white'
                : 'bg-white/90 text-slate-600 hover:bg-rose-50 hover:text-rose-500'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 flex-col justify-between gap-2 p-3.5">
        <div>
          {/* Status + Tier Badges */}
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            {item.isNew && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">
                <Sparkles className="h-3 w-3" />
                新物件
              </span>
            )}
            {item.isPriceDropped && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                <TrendingDown className="h-3 w-3" />
                降價 {item.priceDropAmount.toLocaleString('zh-TW')} 萬
              </span>
            )}
            {item.portalCount >= 2 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-800">
                <Layers className="h-3 w-3" />
                跨 {item.portalCount} 平台合併
                {priceSpread > 0 ? `・價差 ${priceSpread} 萬` : ''}
              </span>
            ) : (
              item.offers.length >= 2 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                  <Layers className="h-3 w-3" />
                  同戶 {item.offers.length} 筆刊登
                  {priceSpread > 0 ? `・價差 ${priceSpread} 萬` : ''}
                </span>
              )
            )}
            {item.builderMatch && tierMeta && (
              <span
                title={
                  item.builderMatch.regionLabel
                    ? `依「${item.builderMatch.regionLabel}」獨立分級評定`
                    : undefined
                }
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${tierMeta.badgeClass}`}
              >
                <Award className="h-3 w-3" />
                {item.builderMatch.regionLabel ? `${item.builderMatch.regionLabel} ` : ''}
                {tierMeta.shortLabel} {item.builderMatch.groupName}
                {item.builderMatch.isSubsidiary
                  ? ` · ${item.builderMatch.matchedEntity}（子公司）`
                  : ''}
              </span>
            )}
            {item.coordinateQuality === 'district' && (
              <span
                title="此來源僅提供行政區／路段，地圖為行政區中心展開定位"
                className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-500"
              >
                行政區約略定位
              </span>
            )}
          </div>

          <h3 className="text-sm font-bold text-slate-900 group-hover:text-indigo-700">
            {item.title}
          </h3>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
            <span className="inline-flex items-center gap-0.5">
              <MapPin className="h-3 w-3 text-slate-400" />
              {item.city}
              {item.district}
              {item.address ? ` · ${item.address}` : ''}
            </span>
            {item.communityName && (
              <span className="font-semibold text-indigo-700">{item.communityName}</span>
            )}
          </div>

          {/* Specs */}
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-700">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium">
              {formatLayout(item)}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium">
              {formatPing(item.totalPing)}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5">
              {formatFloor(item.floor, item.totalFloor)}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5">
              屋齡 {formatHouseAge(item.houseAge)}
            </span>
            {(item.parkingStatus === 'yes' || item.hasParking) && (
              <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                <Car className="h-3 w-3" />
                含車位
              </span>
            )}
            {item.parkingStatus === 'unknown' && !item.hasParking && (
              <span
                title="此平台列表頁未標註車位資訊，建議點擊來源連結確認"
                className="inline-flex items-center gap-0.5 rounded-md bg-amber-50 px-2 py-0.5 font-medium text-amber-800"
              >
                <Car className="h-3 w-3" />
                車位待確認
              </span>
            )}
          </div>
        </div>

        {/* Cross-platform offers comparison + Price */}
        <div className="flex flex-wrap items-end justify-between gap-2 border-t border-slate-100 pt-2">
          <div className="flex flex-wrap gap-1.5" onClick={(e) => e.stopPropagation()}>
            {item.offers.map((offer, idx) => (
              <a
                key={`${offer.portalId}-${idx}`}
                href={offer.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                  idx === 0
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300'
                }`}
              >
                <span>{offer.portalName}</span>
                <span className="text-rose-600">{offer.price.toLocaleString('zh-TW')}萬</span>
                <ExternalLink className="h-3 w-3 opacity-70" />
              </a>
            ))}
          </div>

          <div className="text-right">
            <div className="text-lg font-extrabold tracking-tight text-rose-600">
              {formatPrice(item.minPrice)}
              {priceSpread > 0 && (
                <span className="ml-1 text-xs font-semibold text-slate-400">起</span>
              )}
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              {formatUnitPrice(item.unitPrice)}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
