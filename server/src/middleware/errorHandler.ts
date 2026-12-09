import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import type { ProblemDetails } from '../types/dto.js';
import type { AppError } from '../types/result.js';

export function sendProblemDetails(
  res: Response,
  status: number,
  title: string,
  detail: string,
  instance: string,
  errors?: Record<string, readonly string[]>
): void {
  const body: ProblemDetails = {
    type: `https://httpstatuses.com/${status}`,
    title,
    status,
    detail,
    instance,
    ...(errors ? { errors } : {}),
  };

  res.status(status).type('application/problem+json').json(body);
}

export function sendAppError(res: Response, err: AppError, instance: string): void {
  sendProblemDetails(res, err.statusCode, err.code, err.message, instance);
}

// Global error-handling middleware that never leaks internal stack traces.
export function globalErrorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of err.issues) {
      const key = issue.path.join('.') || 'query';
      fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
    }

    sendProblemDetails(
      res,
      400,
      'Validation Failed',
      'One or more request parameters are invalid.',
      req.originalUrl,
      fieldErrors
    );
    return;
  }

  sendProblemDetails(
    res,
    500,
    'Internal Server Error',
    'An unexpected server error occurred while processing the request.',
    req.originalUrl
  );
}
