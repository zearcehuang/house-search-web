import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { globalErrorHandler, sendProblemDetails } from './middleware/errorHandler.js';
import { createApiRateLimiter } from './middleware/rateLimiter.js';
import { createHousingRouter } from './routes/housingRoutes.js';
import { MultiPortalScanService } from './services/multiPortalScanService.js';

export interface CreateAppOptions {
  readonly multiPortalService?: MultiPortalScanService;
  readonly disableRateLimit?: boolean;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_ORIGIN.split(',').map((o) => o.trim()),
      methods: ['GET'],
      credentials: false,
    })
  );
  app.use(express.json({ limit: '64kb' }));

  if (!options.disableRateLimit) {
    app.use('/api/v1', createApiRateLimiter());
  }

  const portalService = options.multiPortalService ?? new MultiPortalScanService();

  app.use('/api/v1', createHousingRouter(portalService));

  app.use((req, res) => {
    sendProblemDetails(
      res,
      404,
      'Not Found',
      `Endpoint ${req.path} does not exist.`,
      req.originalUrl
    );
  });

  app.use(globalErrorHandler);

  return app;
}
