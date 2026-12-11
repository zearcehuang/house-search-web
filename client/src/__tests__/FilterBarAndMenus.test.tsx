import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FilterBar } from '../components/FilterBar';
import { OtherPortalsMenu } from '../components/OtherPortalsMenu';
import { DEFAULT_FILTERS } from '../hooks/useSearchFilters';

describe('FilterBar & OtherPortalsMenu UX upgrades', () => {
  it('auto-hides subarea dropdown when district has no subareas and applies quick price presets instantly', async () => {
    const user = userEvent.setup();
    const onUpdateFilters = vi.fn();

    render(
      <FilterBar
        filters={{ ...DEFAULT_FILTERS, postCode: '220', sid: '' }}
        cityGroups={[{ part: '北部', cities: [{ name: '新北市', code: 'F', available: true }] }]}
        areas={[{ name: '板橋區', postCode: '220', lat: 25.01, lng: 121.46 }]}
        subareas={[]}
        builderTiersCatalog={[]}
        builderGroupsCatalog={[]}
        isScanning={false}
        onUpdateFilters={onUpdateFilters}
        onTriggerScan={vi.fn()}
        onResetFilters={vi.fn()}
      />
    );

    expect(screen.queryByLabelText('選擇生活圈')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /總價/ }));
    await user.click(screen.getByRole('button', { name: '1500~2500萬' }));

    expect(onUpdateFilters).toHaveBeenCalledWith({ minPrice: 1500, maxPrice: 2500 });
  });

  it('collapses direct-link portals into OtherPortalsMenu dropdown with pre-filled URLs', async () => {
    const user = userEvent.setup();
    render(
      <OtherPortalsMenu
        portals={[
          {
            id: 'sinyi',
            name: '信義房屋',
            status: 'csr-only',
            fetchedCount: 0,
            searchUrl: 'https://www.sinyi.com.tw/buy/list/NewTaipei-city/242-zip/default-desc/index',
            message: '點擊直連官網',
            durationMs: 0,
          },
          {
            id: 'rakuya',
            name: '樂屋網',
            status: 'csr-only',
            fetchedCount: 0,
            searchUrl: 'https://www.rakuya.com.tw/sell/result?city=2&zipcode=242',
            message: '點擊直連官網',
            durationMs: 0,
          },
        ]}
      />
    );

    await user.click(screen.getByRole('button', { name: /其他平台直連 \(2\)/ }));
    const sinyiLink = screen.getByRole('link', { name: /信義房屋/ });
    expect(sinyiLink).toHaveAttribute('href', expect.stringContaining('242-zip'));
  });
});
