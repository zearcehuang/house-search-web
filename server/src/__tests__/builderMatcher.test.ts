import { describe, expect, it } from 'vitest';
import { matchListingBuilder, satisfiesBuilderFilter } from '../services/builderMatcher.js';

describe('builderMatcher (region-isolated independent tiering)', () => {
  it('matches Taichung Tier 0 parent builder and subsidiary strictly in Taichung region', () => {
    const longbao = matchListingBuilder({
      cityCode: 'B',
      communityName: '龍寶晴臻邸',
      title: '朝南三房',
    });
    expect(longbao).not.toBeNull();
    expect(longbao?.regionId).toBe('taichung');
    expect(longbao?.regionLabel).toBe('台中／中部');
    expect(longbao?.tier).toBe('tier0');
    expect(longbao?.groupName).toBe('龍寶建設');

    const liren = satisfiesBuilderFilter(
      {
        city: '台中市',
        builderName: '理仁建設股份有限公司',
        communityName: '理仁柏舍',
        title: '高樓三房',
      },
      { builderTiers: ['tier0'], builderIds: [], includeSubsidiaries: true }
    );
    expect(liren.matched).toBe(true);
    expect(liren.builderMatch?.groupId).toBe('lianju');
    expect(liren.builderMatch?.isSubsidiary).toBe(true);
  });

  it('assigns different independent tiers to the same cross-region builder across Taipei vs Taichung', () => {
    const huakuTaipei = matchListingBuilder({
      cityCode: 'F',
      communityName: '華固國家置地',
      title: '高樓景觀宅',
    });
    const huakuTaichung = matchListingBuilder({
      cityCode: 'B',
      communityName: '華固頂匯',
      title: '水湳三房',
    });

    expect(huakuTaipei?.regionId).toBe('taipei');
    expect(huakuTaipei?.tier).toBe('tier0');
    expect(huakuTaichung?.regionId).toBe('taichung');
    expect(huakuTaichung?.tier).toBe('tier1');

    const kindomTaipei = matchListingBuilder({ city: '新北市', communityName: '冠德鼎苑' });
    const kindomTaichung = matchListingBuilder({ city: '台中市', communityName: '冠德文心綻' });
    expect(kindomTaipei?.tier).toBe('tier1');
    expect(kindomTaichung?.tier).toBe('tier2');
  });

  it('strictly isolates regions so Taichung-only builders do not match in Taipei and vice versa', () => {
    const lianjuInTaipei = matchListingBuilder({
      cityCode: 'F',
      communityName: '聯聚概念宅',
      title: '新莊三房',
    });
    expect(lianjuInTaipei).toBeNull();

    const yuanliInTaichung = matchListingBuilder({
      cityCode: 'B',
      communityName: '元利花園',
      title: '西屯三房',
    });
    expect(yuanliInTaichung).toBeNull();
  });

  it('excludes pure mass-market builders (茂德, 麗寶, 興富發) from T0-T2', () => {
    expect(matchListingBuilder({ cityCode: 'F', builderName: '茂德建設', title: '新莊兩房' })).toBeNull();
    expect(matchListingBuilder({ cityCode: 'B', builderName: '興富發建設', title: '市政愛悅' })).toBeNull();
    expect(matchListingBuilder({ cityCode: 'F', builderName: '名軒開發', title: '麗寶體系' })).toBeNull();
  });

  it('matches Taoyuan/Hsinchu and Tainan/Kaohsiung regional reputation builders', () => {
    const kunshan = matchListingBuilder({ cityCode: 'J', communityName: '坤山央央' });
    expect(kunshan?.regionId).toBe('taoyuan_hsinchu');
    expect(kunshan?.tier).toBe('tier0');

    const huangyuan = matchListingBuilder({ cityCode: 'E', communityName: '皇苑御皇苑' });
    expect(huangyuan?.regionId).toBe('tainan_kaohsiung');
    expect(huangyuan?.tier).toBe('tier0');

    const yongxin = matchListingBuilder({ city: '高雄市', builderName: '永信建設' });
    expect(yongxin?.regionId).toBe('tainan_kaohsiung');
    expect(yongxin?.tier).toBe('tier2');
  });

  it('respects includeSubsidiaries=false when filtering', () => {
    const excluded = satisfiesBuilderFilter(
      { cityCode: 'B', builderName: '惠昇建設', title: '機捷三房' },
      { builderTiers: ['tier1'], builderIds: [], includeSubsidiaries: false }
    );
    expect(excluded.matched).toBe(false);
    expect(excluded.builderMatch).toBeNull();

    const included = satisfiesBuilderFilter(
      { cityCode: 'B', builderName: '惠昇建設', title: '機捷三房' },
      { builderTiers: ['tier1'], builderIds: [], includeSubsidiaries: true }
    );
    expect(included.matched).toBe(true);
    expect(included.builderMatch?.groupId).toBe('huiyu');
  });
});
