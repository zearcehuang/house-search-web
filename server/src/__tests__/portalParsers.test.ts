import { describe, expect, it } from 'vitest';
import { FiveNineOneAdapter } from '../adapters/portals/fiveNineOneAdapter.js';
import { HbhousingAdapter } from '../adapters/portals/hbhousingAdapter.js';
import { HousefunAdapter, parseHousefunSsrHtml } from '../adapters/portals/housefunAdapter.js';
import { HousepriceAdapter, parseHousepriceSsrHtml } from '../adapters/portals/housepriceAdapter.js';
import { RakuyaPortalAdapter } from '../adapters/portals/standardPortalAdapters.js';

describe('Multi-Page Portal Adapters & HTML Parsers', () => {
  it('builds paginated URLs for 591 (firstRow) and Hbhousing (zip + N-page)', () => {
    const adapter591 = new FiveNineOneAdapter();
    const url591P2 = adapter591.buildSearchUrl(
      { cityCode: 'F', postCode: '242', rooms: [2, 3], hasParking: true },
      2
    );
    expect(url591P2).toContain('regionid=3');
    expect(url591P2).toContain('section=44');
    expect(url591P2).toContain('firstRow=30');

    const adapterHbh = new HbhousingAdapter();
    const urlHbhP2 = adapterHbh.buildSearchUrl(
      { cityCode: 'F', postCode: '242', rooms: [2, 3], hasParking: true },
      2
    );
    expect(decodeURIComponent(urlHbhP2)).toBe('https://www.hbhousing.com.tw/buyhouse/新北市/242/2-page');
  });

  it('parses Housefun SSR listing cards including exact GPS coordinates and parking', () => {
    const sampleHtml = `
      <section class="m-list-obj">
        <a href="/buy/house/6692964" class="m-list-figure">
          <figure><img src="https://cloudfps.hfcdn.com/v1/image/?key=abc&amp;width=600" alt="豐年街採光三房" /></figure>
        </a>
        <div class="m-list-data">
          <div class="casename"><a href="/buy/house/6692964">豐年街一手屋主方正採光三房車</a></div>
          <div class="address-map">
            <address class="address">新北市新莊區豐年街</address>
            <a data-id="6692964" data-latitude="25.02988" data-longitude="121.44655">看地圖</a>
          </div>
          <div class="ping-pattern">
            <span class="ping-number"><em class="number">38.28</em><em class="postfix">坪</em></span>
            <em class="pattern">3房(室)2廳2衛</em>
            <span class="floor">5/12<em class="postfix">樓</em></span>
            <em class="park">含車位</em>
          </div>
          <div class="info">
            <em class="update">4小時前刷新</em>
            <span class="broker"><em class="brand">永慶不動產</em></span>
          </div>
          <div class="price">
            <span class="Unit-price"><em class="wording">41.75萬/坪</em></span>
            <a href="/buy/house/6692964" class="discount-price"><em class="number">1,598</em><em class="postfix">萬</em></a>
          </div>
        </div>
      </section>
    `;

    const items = parseHousefunSsrHtml(sampleHtml, {
      cityCode: 'F',
      cityName: '新北市',
      expectedDistrictName: '新莊區',
      defaultLat: 25.0438,
      defaultLng: 121.4514,
    });

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      portalId: 'housefun',
      externalId: 'hf-6692964',
      district: '新莊區',
      address: '豐年街',
      totalPrice: 1598,
      unitPrice: 41.75,
      totalPing: 38.28,
      rooms: 3,
      livingRooms: 2,
      bathrooms: 2,
      floor: 5,
      totalFloor: 12,
      hasParking: true,
      parkingStatus: 'yes',
      coordinateQuality: 'exact',
      latitude: 25.02988,
      longitude: 121.44655,
    });

    const hf = new HousefunAdapter();
    expect(decodeURIComponent(hf.buildSearchUrl({ cityCode: 'F', postCode: '242', rooms: [], hasParking: true }, 3)))
      .toContain('新北市-新莊區_c/?od=UpdateDown&pg=3');
  });

  it('parses 5168 Houseprice SSR cards including community name, age, and parking badge', () => {
    const sampleHtml = `
      <li class="group flex space-x-5 border-b bg-white">
        <a href="https://buy.houseprice.tw/house/38698773_307901/">
          <img src="https://hq.houseol.com.tw/images/sample.jpg" alt="副都心三房車" />
        </a>
        <h3><a href="https://buy.houseprice.tw/house/38698773_307901/" title="副都心三房車&#x1F44D;">副都心三房車</a></h3>
        <p class="text-sm">
          <span>建物 54.43坪</span>
          <span>3房(室)2廳2衛</span>
          <span>10.3年</span>
          <span>14/19樓</span>
        </p>
        <div><i class="fas fa-map-marker-alt"></i><div>新莊區福壽街</div></div>
        <div><i class="fas fa-building"></i><div>都峰苑二期</div></div>
        <div><span class="text-2xl font-bold text-c-orange-700">3,580</span><span>萬</span></div>
        <div>( 含車位 )</div>
        <div>單價 65.8 萬</div>
      </li>
    `;

    const items = parseHousepriceSsrHtml(sampleHtml, {
      cityCode: 'F',
      cityName: '新北市',
      expectedDistrictName: '新莊區',
      defaultLat: 25.0438,
      defaultLng: 121.4514,
    });

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      portalId: 'houseprice',
      externalId: 'hp-38698773_307901',
      communityName: '都峰苑二期',
      district: '新莊區',
      address: '福壽街',
      totalPrice: 3580,
      unitPrice: 65.8,
      totalPing: 54.43,
      rooms: 3,
      houseAge: 10.3,
      floor: 14,
      totalFloor: 19,
      hasParking: true,
    });

    const hp = new HousepriceAdapter();
    expect(decodeURIComponent(hp.buildSearchUrl({ cityCode: 'B', rooms: [], hasParking: false, minPrice: 1000, maxPrice: 2500 }, 2)))
      .toContain('台中市_city/1000-2500_price/?p=2');
  });

  it('resolves non-SSR direct-link portals in 0ms without making upstream HTTP requests', async () => {
    const rakuya = new RakuyaPortalAdapter();
    const outcome = await rakuya.fetchLive({
      cityCode: 'F',
      postCode: '242',
      rooms: [2, 3],
      hasParking: true,
      minPrice: 1200,
      maxPrice: 2500,
    });
    expect(outcome.durationMs).toBe(0);
    expect(outcome.status).toBe('csr-only');
    expect(outcome.searchUrl).toContain('zipcode=242');
    expect(decodeURIComponent(outcome.searchUrl)).toContain('price=1200~2500');
  });
});
