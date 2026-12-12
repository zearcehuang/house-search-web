import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BuilderFilterPopover } from '../components/BuilderFilterPopover';
import type { BuilderGroup, BuilderTierInfo } from '../types/housing';

const TIERS: readonly BuilderTierInfo[] = [
  { id: 'tier0', label: 'Tier 0 頂級口碑', description: '頂尖豪宅' },
  { id: 'tier1', label: 'Tier 1 一線品牌', description: '一線品牌' },
  { id: 'tier2', label: 'Tier 2 優質中堅', description: '優質中堅' },
];

const GROUPS: readonly BuilderGroup[] = [
  {
    id: 'lianju',
    tier: 'tier0',
    name: '聯聚建設',
    regions: ['台中'],
    description: '台中七期豪宅指標',
    parentKeywords: ['聯聚'],
    subsidiaries: [{ name: '理仁建設', keywords: ['理仁'] }],
  },
];

describe('BuilderFilterPopover', () => {
  it('stays collapsed as "品牌建商：不限" by default and expands on demand', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <BuilderFilterPopover
        tiers={TIERS}
        groups={GROUPS}
        selectedTiers={[]}
        selectedBuilderIds={[]}
        includeSubsidiaries={true}
        onChange={onChange}
      />
    );

    const trigger = screen.getByRole('button', { name: /品牌建商：不限/ });
    expect(trigger).toBeInTheDocument();
    // Subsidiary checkbox & tier buttons are hidden until the user opts in
    expect(screen.queryByLabelText('含子公司')).not.toBeInTheDocument();

    await user.click(trigger);
    expect(screen.getByText(/品牌建商篩選（選填・預設不限）/)).toBeInTheDocument();
    expect(screen.getByLabelText('含子公司')).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'T0 頂級' }));
    expect(onChange).toHaveBeenCalledWith({ builderTiers: ['tier0'] });
  });

  it('shows active summary and clear button when a builder tier is selected', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <BuilderFilterPopover
        tiers={TIERS}
        groups={GROUPS}
        selectedTiers={['tier0']}
        selectedBuilderIds={[]}
        includeSubsidiaries={true}
        onChange={onChange}
      />
    );

    expect(screen.getByRole('button', { name: /品牌建商：T0/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '清除品牌建商條件' }));
    expect(onChange).toHaveBeenCalledWith({ builderTiers: [], builderIds: [] });
  });

  it('displays active region label in trigger and popover header when regionLabel is provided', async () => {
    const user = userEvent.setup();
    render(
      <BuilderFilterPopover
        regionLabel="台中／中部"
        tiers={TIERS}
        groups={GROUPS}
        selectedTiers={[]}
        selectedBuilderIds={[]}
        includeSubsidiaries={true}
        onChange={vi.fn()}
      />
    );

    const trigger = screen.getByRole('button', { name: /台中／中部品牌建商：不限/ });
    await user.click(trigger);
    expect(screen.getByText(/依目前區域獨立分級：台中／中部/)).toBeInTheDocument();
  });
});
