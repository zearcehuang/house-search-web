import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MapLayerControl } from '../components/MapLayerControl';
import { DEFAULT_MAP_LAYER_PREFS } from '../config/mapTiles';

describe('MapLayerControl', () => {
  it('switches free basemaps and toggles official NLSC overlays', async () => {
    const user = userEvent.setup();
    const onSelectBaseMap = vi.fn();
    const onToggleOverlay = vi.fn();
    const onChangeOpacity = vi.fn();

    render(
      <MapLayerControl
        prefs={{ ...DEFAULT_MAP_LAYER_PREFS, enabledOverlays: ['nlsc-urban'] }}
        effectiveBaseMapId="nlsc-emap"
        onSelectBaseMap={onSelectBaseMap}
        onToggleOverlay={onToggleOverlay}
        onChangeOpacity={onChangeOpacity}
      />
    );

    const trigger = screen.getByRole('button', { name: '地圖圖層設定' });
    expect(trigger).toHaveTextContent('+1');

    await user.click(trigger);

    expect(screen.getByText('臺灣通用電子地圖')).toBeInTheDocument();
    expect(screen.getByText('正射衛星混合圖')).toBeInTheDocument();
    expect(screen.getByText('OpenStreetMap 標準圖')).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: '疊加圖層透明度' })).toBeInTheDocument();

    await user.click(screen.getByText('正射衛星混合圖'));
    expect(onSelectBaseMap).toHaveBeenCalledWith('nlsc-photo-mix');

    await user.click(screen.getByLabelText(/段籍／地段界線/));
    expect(onToggleOverlay).toHaveBeenCalledWith('nlsc-landsect');
  });
});
