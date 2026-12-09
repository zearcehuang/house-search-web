import { describe, expect, it } from 'vitest';
import { matchListingBuilder, satisfiesBuilderFilter } from '../services/builderMatcher.js';

describe('builderMatcher', () => {
  it('matches Tier 0 parent builder from community name', () => {
    const match = matchListingBuilder({ communityName: '龍寶晴臻邸', title: '朝南三房' });
    expect(match).not.toBeNull();
    expect(match?.tier).toBe('tier0');
    expect(match?.groupName).toBe('龍寶建設');
    expect(match?.isSubsidiary).toBe(false);
  });

  it('matches Tier 0 subsidiary (理仁建設 -> 聯聚建設) when includeSubsidiaries is true', () => {
    const result = satisfiesBuilderFilter(
      { builderName: '理仁建設股份有限公司', communityName: '理仁柏舍', title: '高樓三房' },
      { builderTiers: ['tier0'], builderIds: [], includeSubsidiaries: true }
    );
    expect(result.matched).toBe(true);
    expect(result.builderMatch?.groupId).toBe('lianju');
    expect(result.builderMatch?.matchedEntity).toBe('理仁建設');
    expect(result.builderMatch?.isSubsidiary).toBe(true);
  });

  it('excludes subsidiary match when includeSubsidiaries is false', () => {
    const result = satisfiesBuilderFilter(
      { builderName: '名軒開發股份有限公司', communityName: '名軒富麗', title: '邊間三房' },
      { builderTiers: ['tier2'], builderIds: [], includeSubsidiaries: false }
    );
    expect(result.matched).toBe(false);
    expect(result.builderMatch).toBeNull();
  });

  it('matches Tier 1 subsidiary (惠昇建設 -> 惠宇建設) and Tier 2 subsidiary (潤隆 -> 興富發)', () => {
    const huiyuSub = matchListingBuilder({ builderName: '惠昇建設', title: '機捷三房' });
    expect(huiyuSub?.tier).toBe('tier1');
    expect(huiyuSub?.groupName).toBe('惠宇建設');
    expect(huiyuSub?.isSubsidiary).toBe(true);

    const runlongSub = matchListingBuilder({ builderName: '潤隆建設', communityName: '市政愛悅' });
    expect(runlongSub?.tier).toBe('tier2');
    expect(runlongSub?.groupName).toBe('興富發集團');
    expect(runlongSub?.isSubsidiary).toBe(true);
  });

  it('filters by specific builderIds', () => {
    const hit = satisfiesBuilderFilter(
      { communityName: '國泰MOST+', title: '質感兩房' },
      { builderTiers: [], builderIds: ['cathay'], includeSubsidiaries: true }
    );
    expect(hit.matched).toBe(true);

    const miss = satisfiesBuilderFilter(
      { communityName: '順天KING’S ROAD', title: '高樓三房' },
      { builderTiers: [], builderIds: ['cathay'], includeSubsidiaries: true }
    );
    expect(miss.matched).toBe(false);
  });
});
