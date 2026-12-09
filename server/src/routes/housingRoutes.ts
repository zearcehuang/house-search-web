import { Router, type NextFunction, type Request, type Response } from 'express';
import { BUILDER_GROUPS } from '../data/builderRegistry.js';
import {
  getAreasByCityCode,
  getSubareasByPostCode,
  resolveLocationByCoordinates,
  TAIWAN_CITY_GROUPS,
} from '../data/taiwanLocations.js';
import { sendAppError } from '../middleware/errorHandler.js';
import {
  areasQuerySchema,
  portalScanQuerySchema,
  resolveLocationQuerySchema,
  subareasQuerySchema,
} from '../schemas/portalSchemas.js';
import type { MultiPortalScanService } from '../services/multiPortalScanService.js';

type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<void>;

function asyncRoute(fn: AsyncHandler): AsyncHandler {
  return async (req, res, next) => {
    try {
      await fn(req, res, next);
    } catch (error) {
      next(error);
    }
  };
}

export function createHousingRouter(multiPortalService: MultiPortalScanService): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      version: 'v1',
      mode: 'multi-portal',
      timestamp: new Date().toISOString(),
    });
  });

  // Returns structured Tier 0-2 developer groups and subsidiaries for frontend filters.
  router.get('/builders', (_req, res) => {
    res.json({
      tiers: [
        { id: 'tier0', label: 'Tier 0 頂級口碑', description: '頂尖豪宅・極致口碑標竿' },
        { id: 'tier1', label: 'Tier 1 一線品牌', description: '全國與區域金字招牌建商' },
        { id: 'tier2', label: 'Tier 2 優質中堅', description: '上市櫃主流與區域口碑建商' },
      ],
      groups: BUILDER_GROUPS,
    });
  });

  // Built-in Taiwan locations (zero external dependency, instant response).
  router.get('/locations/cities', (_req, res) => {
    res.json({ items: TAIWAN_CITY_GROUPS });
  });

  router.get('/locations/areas', (req, res) => {
    const parsed = areasQuerySchema.parse(req.query);
    const items = getAreasByCityCode(parsed.cityCode).map(({ name, postCode, lat, lng }) => ({
      name,
      postCode,
      lat,
      lng,
    }));
    res.json({ items });
  });

  router.get('/locations/subareas', (req, res) => {
    const parsed = subareasQuerySchema.parse(req.query);
    res.json({ items: getSubareasByPostCode(parsed.postCode) });
  });

  // Reverse-resolves map center coordinates & zoom to the closest Taiwan city/district.
  router.get('/locations/resolve', (req, res) => {
    const parsed = resolveLocationQuerySchema.parse(req.query);
    res.json(resolveLocationByCoordinates(parsed.lat, parsed.lng, parsed.zoom));
  });

  router.get('/portals', (_req, res) => {
    res.json({ portals: multiPortalService.getCatalog() });
  });

  router.get(
    '/portals/scan',
    asyncRoute(async (req, res) => {
      const parsed = portalScanQuerySchema.parse(req.query);
      const result = await multiPortalService.scan(parsed);
      if (!result.ok) {
        sendAppError(res, result.error, req.originalUrl);
        return;
      }
      res.json(result.value);
    })
  );

  return router;
}
