import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FavoritePresetsBar } from '../components/FavoritePresetsBar';
import { DEFAULT_FAVORITE_PRESETS } from '../hooks/useFavoritePresets';
import { DEFAULT_FILTERS } from '../hooks/useSearchFilters';

describe('FavoritePresetsBar', () => {
  it('defaults parking ON without specifying brand builders across default filters and presets', async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    const onSave = vi.fn();

    expect(DEFAULT_FILTERS.hasParking).toBe(true);
    expect(DEFAULT_FILTERS.builderTiers).toEqual([]);
    expect(DEFAULT_FILTERS.builderIds).toEqual([]);
    expect(DEFAULT_FAVORITE_PRESETS).toHaveLength(2);
    expect(DEFAULT_FAVORITE_PRESETS.every((p) => p.filters.hasParking === true)).toBe(true);
    expect(
      DEFAULT_FAVORITE_PRESETS.every(
        (p) => (p.filters.builderTiers?.length ?? 0) === 0 && (p.filters.builderIds?.length ?? 0) === 0
      )
    ).toBe(true);

    render(
      <FavoritePresetsBar
        presets={DEFAULT_FAVORITE_PRESETS}
        currentFilters={DEFAULT_FILTERS}
        onApplyPreset={onApply}
        onSaveCurrentAsPreset={onSave}
        onRemovePreset={vi.fn()}
        onResetDefaults={vi.fn()}
      />
    );

    expect(
      screen.getByRole('button', { name: '新莊市區生活圈（2-3房・含車位）' })
    ).toBeInTheDocument();
    const taichungBtn = screen.getByRole('button', { name: '台中全區（2-3房・含車位）' });
    expect(taichungBtn).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /品牌建商/ })).not.toBeInTheDocument();

    await user.click(taichungBtn);
    expect(onApply).toHaveBeenCalledWith(DEFAULT_FAVORITE_PRESETS[1]);

    await user.click(screen.getByRole('button', { name: '儲存目前條件為最愛' }));
    await user.type(screen.getByPlaceholderText(/輸入最愛條件名稱/), '台中精選');
    await user.click(screen.getByRole('button', { name: '儲存' }));
    expect(onSave).toHaveBeenCalledWith('台中精選');
  });
});
