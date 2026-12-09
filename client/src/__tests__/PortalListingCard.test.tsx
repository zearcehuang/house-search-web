import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PortalListingCard } from '../components/PortalListingCard';
import type { AggregatedPortalListing } from '../types/portal';

const sampleItem: AggregatedPortalListing = {
  id: 'mock-591-b1',
  dedupeKey: '台中市西屯區理仁柏舍|36|F19|R3',
  normalizedAddress: '台中市西屯區惠安巷18號19F',
  title: '理仁柏舍高樓視野三房雙平車',
  communityName: '理仁柏舍',
  builderName: '理仁建設股份有限公司',
  builderMatch: {
    groupId: 'lianju',
    tier: 'tier0',
    groupName: '聯聚建設',
    matchedEntity: '理仁建設',
    isSubsidiary: true,
    matchedBy: 'builder_field',
  },
  city: '台中市',
  district: '西屯區',
  address: '惠安巷18號19樓',
  totalPrice: 3620,
  minPrice: 3620,
  maxPrice: 3680,
  unitPrice: 66.3,
  totalPing: 54.6,
  rooms: 3,
  livingRooms: 2,
  bathrooms: 2,
  floor: 19,
  totalFloor: 27,
  houseAge: 2.1,
  buildingCategory: 0,
  hasParking: true,
  parkingStatus: 'yes',
  latitude: 24.1618,
  longitude: 120.6462,
  coordinateQuality: 'exact',
  coverImage: '',
  tags: ['近捷運市政府站'],
  offers: [
    {
      portalId: 'sinyi',
      portalName: '信義房屋',
      url: 'https://www.sinyi.com.tw/',
      price: 3620,
      unitPrice: 66.3,
      updatedText: '今日新上架',
    },
    {
      portalId: '591',
      portalName: '591 售屋網',
      url: 'https://sale.591.com.tw/',
      price: 3680,
      unitPrice: 67.4,
      updatedText: '12分鐘前',
    },
  ],
  portalCount: 2,
  isNew: true,
  isPriceDropped: true,
  priceDropAmount: 80,
  firstSeenAt: '2026-12-09T00:00:00Z',
  lastSeenAt: '2026-12-09T00:00:00Z',
};

describe('PortalListingCard', () => {
  it('renders new badge, price drop, multi-portal spread, Tier 0 subsidiary, and offer links', () => {
    render(
      <PortalListingCard
        item={sampleItem}
        isFavorite={false}
        isComparing={false}
        onSelect={vi.fn()}
        onToggleFavorite={vi.fn()}
        onToggleCompare={vi.fn()}
      />
    );

    expect(screen.getByText('新物件')).toBeInTheDocument();
    expect(screen.getByText('降價 80 萬')).toBeInTheDocument();
    expect(screen.getByText(/跨 2 平台合併・價差 60 萬/)).toBeInTheDocument();
    expect(screen.getByText(/T0 聯聚建設/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /信義房屋/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /591 售屋網/ })).toBeInTheDocument();
    expect(screen.queryByText('行政區約略定位')).not.toBeInTheDocument();
  });

  it('shows district approximation badge and triggers onHover callback for map sync', async () => {
    const user = userEvent.setup();
    const onHover = vi.fn();

    render(
      <PortalListingCard
        item={{
          ...sampleItem,
          coordinateQuality: 'district',
          hasParking: false,
          parkingStatus: 'unknown',
        }}
        isFavorite={false}
        isComparing={false}
        isHighlighted={true}
        onHover={onHover}
        onSelect={vi.fn()}
        onToggleFavorite={vi.fn()}
        onToggleCompare={vi.fn()}
      />
    );

    expect(screen.getByText('行政區約略定位')).toBeInTheDocument();
    expect(screen.getByText('車位待確認')).toBeInTheDocument();
    const card = screen.getByRole('article');
    await user.hover(card);
    expect(onHover).toHaveBeenCalledWith(sampleItem.id);
    await user.unhover(card);
    expect(onHover).toHaveBeenCalledWith(null);
  });
});
