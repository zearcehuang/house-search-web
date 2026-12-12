import { Router, type NextFunction, type Request, type Response } from 'express';
import {
  BUILDER_REGION_CATALOGS,
  getBuilderCatalogForCity,
} from '../data/builderRegistry.js';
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

function writeSseEvent(res: Response, event: string, data: unknown): void {
  if (res.writableEnded) return;
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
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

  // Returns region-scoped Tier 0-2 developer catalogs (optional ?cityCode= selects active region).
  router.get('/builders', (req, res) => {
    const cityCode = typeof req.query.cityCode === 'string' ? req.query.cityCode.trim() : undefined;
    const activeRegion = getBuilderCatalogForCity(cityCode);
    res.json({
      activeRegion,
      tiers: activeRegion.tiers,
      groups: activeRegion.groups,
      regions: BUILDER_REGION_CATALOGS,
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
      const abortController = new AbortController();
      req.on('close', () => {
        if (!res.writableEnded) {
          abortController.abort();
        }
      });

      const result = await multiPortalService.scan(parsed, abortController.signal);
      if (abortController.signal.aborted || res.writableEnded) return;
      if (!result.ok) {
        sendAppError(res, result.error, req.originalUrl);
        return;
      }
      res.json(result.value);
    })
  );

  // Progressive SSE streaming scan: pushes partial results as each live portal page finishes.
  router.get(
    '/portals/scan/stream',
    asyncRoute(async (req, res) => {
      const parsed = portalScanQuerySchema.parse(req.query);

      res.status(200);
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders();

      const abortController = new AbortController();
      req.on('close', () => {
        abortController.abort();
      });

      try {
        const result = await multiPortalService.scanStream(
          parsed,
          (snapshot) => {
            writeSseEvent(res, 'update', snapshot);
          },
          abortController.signal
        );

        if (abortController.signal.aborted || res.writableEnded) return;

        if (!result.ok) {
          writeSseEvent(res, 'scan_error', { detail: result.error.message });
        } else {
          writeSseEvent(res, 'done', result.value);
        }
      } catch (error) {
        if (!abortController.signal.aborted && !res.writableEnded) {
          writeSseEvent(res, 'scan_error', {
            detail: error instanceof Error ? error.message : '掃描過程發生異常',
          });
        }
      } finally {
        if (!res.writableEnded) {
          res.end();
        }
      }
    })
  );

  return router;
}
