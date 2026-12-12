import {
  Award,
  Building,
  ChevronLeft,
  ChevronRight,
  Columns3,
  ExternalLink,
  Heart,
  Info,
  MapPin,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { buildGoogleMapsSearchUrl } from '../api/portalApi';
import type { Listing } from '../types/housing';
import {
  formatBuildingType,
  formatDirection,
  formatFloor,
  formatHouseAge,
  formatLayout,
  formatPing,
  formatPrice,
  formatUnitPrice,
  getBuilderTierMeta,
} from '../utils/formatters';

interface ListingDetailDrawerProps {
  readonly listing: Listing | null;
  readonly isFavorite: boolean;
  readonly isComparing: boolean;
  readonly onClose: () => void;
  readonly onToggleFavorite: (listing: Listing) => void;
  readonly onToggleCompare: (listing: Listing) => void;
}

export function ListingDetailDrawer({
  listing,
  isFavorite,
  isComparing,
  onClose,
  onToggleFavorite,
  onToggleCompare,
}: ListingDetailDrawerProps) {
  const [photoIndex, setPhotoIndex] = useState(0);

  useEffect(() => {
    setPhotoIndex(0);
  }, [listing?.id]);

  useEffect(() => {
    if (!listing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [listing, onClose]);

  if (!listing) return null;

  const photos =
    listing.images.length > 0
      ? listing.images
      : listing.coverImage
        ? [listing.coverImage]
        : [];
  const tierMeta = listing.builderMatch ? getBuilderTierMeta(listing.builderMatch.tier) : null;
  const googleMapsUrl = buildGoogleMapsSearchUrl(listing);

  return (
    <div className="fixed inset-0 z-[1100] flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-indigo-600">
              {listing.communityName || `${listing.city}${listing.district}`}
            </p>
            <h2 className="truncate text-base font-bold text-slate-900">{listing.title}</h2>
          </div>
          <button
            type="button"
            aria-label="關閉詳情"
            onClick={onClose}
            className="ml-2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Photo gallery */}
          <div className="relative overflow-hidden rounded-2xl bg-slate-100">
            {photos.length > 0 ? (
              <>
                <img
                  src={photos[photoIndex]}
                  alt={`${listing.title} 照片 ${photoIndex + 1}`}
                  className="h-64 w-full object-cover"
                />
                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="上一張照片"
                      onClick={() =>
                        setPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length)
                      }
                      className="absolute top-1/2 left-3 -translate-y-1/2 rounded-full bg-slate-900/70 p-1.5 text-white hover:bg-slate-900"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="下一張照片"
                      onClick={() => setPhotoIndex((prev) => (prev + 1) % photos.length)}
                      className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full bg-slate-900/70 p-1.5 text-white hover:bg-slate-900"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <span className="absolute right-3 bottom-3 rounded-full bg-slate-900/75 px-2.5 py-0.5 text-xs font-medium text-white">
                      {photoIndex + 1} / {photos.length}
                    </span>
                  </>
                )}
              </>
            ) : (
              <div className="flex h-48 flex-col items-center justify-center gap-1 text-slate-400">
                <Building className="h-10 w-10" />
                <span className="text-xs">此物件暫無提供照片</span>
              </div>
            )}
          </div>

          {/* Price & actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4">
            <div>
              <div className="text-2xl font-extrabold text-rose-600">
                {formatPrice(listing.totalPrice)}
              </div>
              <div className="mt-0.5 text-xs text-slate-600">
                {formatUnitPrice(listing.unitPrice)}
                {listing.unitPriceNote ? `（${listing.unitPriceNote}）` : ''}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleCompare(listing)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  isComparing
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-400'
                }`}
              >
                <Columns3 className="h-4 w-4" />
                {isComparing ? '已加入比較' : '加入比較'}
              </button>
              <button
                type="button"
                onClick={() => onToggleFavorite(listing)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  isFavorite
                    ? 'border-rose-500 bg-rose-500 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-rose-400'
                }`}
              >
                <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
                {isFavorite ? '已收藏' : '收藏物件'}
              </button>
            </div>
          </div>

          {/* Approximate coordinate notice + Google Maps link */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
            <div className="flex items-start gap-2 text-slate-600">
              {listing.coordinateQuality === 'district' ? (
                <>
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    原平台列表未提供精確經緯度，地圖為行政區中心展開定位。
                  </span>
                </>
              ) : (
                <>
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    {listing.city}
                    {listing.district}
                    {listing.road ? ` ${listing.road}` : ''}
                  </span>
                </>
              )}
            </div>
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 font-semibold text-indigo-700 hover:border-indigo-400 hover:bg-indigo-50"
            >
              在 Google 地圖查看
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          {/* Builder Tier & Subsidiary Info */}
          {(listing.builderMatch || listing.builderName) && (
            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
              <div className="flex flex-wrap items-center gap-2">
                {listing.builderMatch && tierMeta && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${tierMeta.badgeClass}`}
                  >
                    <Award className="h-3.5 w-3.5" />
                    {listing.builderMatch.regionLabel ? `${listing.builderMatch.regionLabel} ` : ''}
                    {tierMeta.fullLabel}
                  </span>
                )}
                <span className="text-sm font-bold text-slate-900">
                  {listing.builderMatch?.groupName ?? listing.builderName}
                </span>
              </div>
              {listing.builderMatch?.isSubsidiary && (
                <p className="mt-1 text-xs text-indigo-800">
                  子公司／關聯品牌：<strong>{listing.builderMatch.matchedEntity}</strong>
                </p>
              )}
              {listing.builderName && (
                <p className="mt-0.5 text-xs text-slate-600">
                  登記建設公司：{listing.builderName}
                </p>
              )}
            </div>
          )}

          {/* Specs grid */}
          <div>
            <h3 className="mb-2.5 text-sm font-bold text-slate-900">物件規格資訊</h3>
            <dl className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-3">
              <SpecCell label="格局" value={formatLayout(listing)} />
              <SpecCell label="總坪數" value={formatPing(listing.totalPing)} />
              <SpecCell label="土地持分" value={formatPing(listing.landPing)} />
              <SpecCell label="樓層" value={formatFloor(listing.floor, listing.totalFloor)} />
              <SpecCell label="屋齡" value={formatHouseAge(listing.houseAge)} />
              <SpecCell label="建物類型" value={formatBuildingType(listing.buildingCategory)} />
              <SpecCell
                label="車位"
                value={
                  listing.parkingStatus === 'yes' || listing.hasParking
                    ? '含車位'
                    : listing.parkingStatus === 'unknown'
                      ? '未標示（待確認）'
                      : '無車位'
                }
              />
              <SpecCell label="座向" value={formatDirection(listing.direction)} />
              <SpecCell
                label="所在路段"
                value={`${listing.district}${listing.road ? ` ${listing.road}` : ''}`}
              />
            </dl>
          </div>

          {/* Tags */}
          {listing.tags.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-bold text-slate-900">周邊機能與特色標籤</h3>
              <div className="flex flex-wrap gap-1.5">
                {listing.tags.map((tag) => (
                  <span
                    key={`${tag.category}-${tag.items.join(',')}`}
                    className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700"
                  >
                    <MapPin className="h-3 w-3 text-indigo-500" />
                    <strong>{tag.category}</strong>
                    {tag.items.length > 0 && <span>：{tag.items.join('、')}</span>}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Broker source links */}
          <div>
            <h3 className="mb-2 text-sm font-bold text-slate-900">六大平台刊登來源</h3>
            <div className="space-y-2">
              {listing.brokerLinks.length > 0 ? (
                listing.brokerLinks.map((broker, idx) => (
                  <a
                    key={`${broker.url}-${idx}`}
                    href={broker.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs transition hover:border-indigo-400 hover:bg-indigo-50/40"
                  >
                    <div>
                      <span className="font-bold text-slate-900">{broker.agencyName}</span>
                      {broker.addedDate && (
                        <span className="ml-2 text-slate-500">更新：{broker.addedDate}</span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 font-semibold text-indigo-600">
                      前往原頁面
                      <ExternalLink className="h-3.5 w-3.5" />
                    </span>
                  </a>
                ))
              ) : listing.sourceUrl ? (
                <a
                  href={listing.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-indigo-600 hover:border-indigo-400 hover:bg-indigo-50/40"
                >
                  <span>{listing.agencyName || '原始待售來源'}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <p className="text-xs text-slate-500">無外部來源連結</p>
              )}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

function SpecCell({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
      <dt className="text-[11px] text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-semibold text-slate-900">{value}</dd>
    </div>
  );
}
