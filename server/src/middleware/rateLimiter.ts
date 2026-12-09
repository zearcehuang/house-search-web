import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import type { ProblemDetails } from '../types/dto.js';

export function createApiRateLimiter() {
  return rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    limit: env.RATE_LIMIT_MAX_REQUESTS,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) => {
      const problem: ProblemDetails = {
        type: 'https://httpstatuses.com/429',
        title: 'Too Many Requests',
        status: 429,
        detail: 'Request rate limit exceeded. Please wait briefly before retrying.',
        instance: req.originalUrl,
      };
      res.status(429).type('application/problem+json').json(problem);
    },
  });
}
