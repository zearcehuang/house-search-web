import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { TtlCache } from '../services/cacheService.js';
import { MultiPortalScanService } from '../services/multiPortalScanService.js';
import { PortalTrackerStore } from '../services/portalTrackerStore.js';

async function createTestApp() {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'routes-test-'));
  const multiPortalService = new MultiPortalScanService(
    undefined,
    new TtlCache(),
    new PortalTrackerStore(path.join(tmpDir, 'tracker.json'))
  );
  const app = createApp({ multiPortalService, disableRateLimit: true });
  return {
    app,
    cleanup: () => fs.rm(tmpDir, { recursive: true, force: true }),
  };
}

describe('Multi-Portal & Locations REST API Routes', () => {
  it('GET /api/v1/health returns ok status in multi-portal mode', async () => {
    const { app, cleanup } = await createTestApp();
    try {
      const res = await request(app).get('/api/v1/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.mode).toBe('multi-portal');
    } finally {
      await cleanup();
    }
  });

  it('GET /api/v1/builders returns region-scoped Tier 0-2 catalogs for Taichung and Taipei', async () => {
    const { app, cleanup } = await createTestApp();
    try {
      const taichungRes = await request(app).get('/api/v1/builders?cityCode=B');
      expect(taichungRes.status).toBe(200);
      expect(taichungRes.body.activeRegion.id).toBe('taichung');
      expect(taichungRes.body.tiers).toHaveLength(3);
      expect(taichungRes.body.regions).toHaveLength(5);
      expect(taichungRes.body.groups.some((g: { id: string; tier: string }) => g.id === 'lianju' && g.tier === 'tier0')).toBe(true);
      expect(taichungRes.body.groups.some((g: { id: string; tier: string }) => g.id === 'huaku' && g.tier === 'tier1')).toBe(true);
      expect(taichungRes.body.groups.some((g: { id: string }) => g.id === 'yuanli')).toBe(false);

      const taipeiRes = await request(app).get('/api/v1/builders?cityCode=F');
      expect(taipeiRes.status).toBe(200);
      expect(taipeiRes.body.activeRegion.id).toBe('taipei');
      expect(taipeiRes.body.groups.some((g: { id: string; tier: string }) => g.id === 'huaku' && g.tier === 'tier0')).toBe(true);
      expect(taipeiRes.body.groups.some((g: { id: string }) => g.id === 'lianju')).toBe(false);
    } finally {
      await cleanup();
    }
  });

  it('serves built-in Taiwan cities, areas with coordinates, and subareas', async () => {
    const { app, cleanup } = await createTestApp();
    try {
      const citiesRes = await request(app).get('/api/v1/locations/cities');
      expect(citiesRes.status).toBe(200);
      expect(citiesRes.body.items.length).toBeGreaterThanOrEqual(3);

      const areasRes = await request(app).get('/api/v1/locations/areas?cityCode=B');
      expect(areasRes.status).toBe(200);
      expect(areasRes.body.items.some((a: { postCode: string }) => a.postCode === '407')).toBe(true);
      expect(typeof areasRes.body.items[0].lat).toBe('number');
      expect(typeof areasRes.body.items[0].lng).toBe('number');

      const subRes = await request(app).get('/api/v1/locations/subareas?postCode=242');
      expect(subRes.status).toBe(200);
      expect(subRes.body.items.some((s: { id: number }) => s.id === 11051)).toBe(true);

      // Reverse-resolve map center to Banqiao district when zoomed in, and Taichung full-city when zoomed out
      const resolveDistrictRes = await request(app).get(
        '/api/v1/locations/resolve?lat=25.0112&lng=121.4590&zoom=14'
      );
      expect(resolveDistrictRes.status).toBe(200);
      expect(resolveDistrictRes.body.cityCode).toBe('F');
      expect(resolveDistrictRes.body.postCode).toBe('220');
      expect(resolveDistrictRes.body.scope).toBe('district');

      const resolveCityRes = await request(app).get(
        '/api/v1/locations/resolve?lat=24.1618&lng=120.6650&zoom=11'
      );
      expect(resolveCityRes.status).toBe(200);
      expect(resolveCityRes.body.cityCode).toBe('B');
      expect(resolveCityRes.body.postCode).toBe('');
      expect(resolveCityRes.body.scope).toBe('city');
    } finally {
      await cleanup();
    }
  });

  it('defaults hasParking=true on /api/v1/portals/scan and allows explicit hasParking=false', async () => {
    const { app, cleanup } = await createTestApp();
    try {
      const defaultRes = await request(app).get(
        '/api/v1/portals/scan?cityCode=B&rooms=2,3&source=mock'
      );
      expect(defaultRes.status).toBe(200);
      expect(defaultRes.body.items.length).toBeGreaterThan(0);
      expect(
        defaultRes.body.items.every((item: { hasParking: boolean }) => item.hasParking === true)
      ).toBe(true);

      const noParkingFilterRes = await request(app).get(
        '/api/v1/portals/scan?cityCode=F&postCode=242&rooms=2,3&hasParking=false&source=mock'
      );
      expect(noParkingFilterRes.status).toBe(200);
      expect(noParkingFilterRes.body.items.some((i: { hasParking: boolean }) => !i.hasParking)).toBe(
        true
      );

      // Dynamic mock coverage ensures non-curated cities/districts (e.g., Kaohsiung Zuoying) also return listings
      const zuoyingRes = await request(app).get(
        '/api/v1/portals/scan?cityCode=E&postCode=813&rooms=2,3&source=mock'
      );
      expect(zuoyingRes.status).toBe(200);
      expect(zuoyingRes.body.items.length).toBeGreaterThan(0);
      expect(zuoyingRes.body.items[0].city).toBe('高雄市');
      expect(zuoyingRes.body.items[0].district).toBe('左營區');
    } finally {
      await cleanup();
    }
  });

  it('returns RFC 7807 ProblemDetails on invalid query parameters and 404 for removed Leju routes', async () => {
    const { app, cleanup } = await createTestApp();
    try {
      const badRes = await request(app).get(
        '/api/v1/portals/scan?cityCode=F&builderTiers=invalid_tier'
      );
      expect(badRes.status).toBe(400);
      expect(badRes.headers['content-type']).toContain('application/problem+json');
      expect(badRes.body.title).toBe('Validation Failed');

      const removedRes = await request(app).get('/api/v1/listings/search?cityCode=F');
      expect(removedRes.status).toBe(404);
      expect(removedRes.headers['content-type']).toContain('application/problem+json');
    } finally {
      await cleanup();
    }
  });
});
