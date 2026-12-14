import type { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { AppError, ValidationError } from '../common/errors/AppError.js';
import { fail } from '../common/utils/apiResponse.js';
import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

const DATABASE_UNAVAILABLE_MESSAGE =
  "We're having trouble connecting right now. Please try again in a few minutes. If the problem continues, contact the site administrator.";

export function notFoundHandler(req: Request, res: Response) {
  fail(res, `Route ${req.method} ${req.originalUrl} not found`, 404);
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ValidationError) {
    fail(res, err.message, err.statusCode, err.details);
    return;
  }

  if (err instanceof AppError && err.isOperational) {
    fail(res, err.message, err.statusCode);
    return;
  }

  if (err instanceof Prisma.PrismaClientInitializationError) {
    logger.error({ err, url: req.originalUrl }, 'Database connection unavailable');
    fail(res, DATABASE_UNAVAILABLE_MESSAGE, 503);
    return;
  }

  logger.error({ err, url: req.originalUrl }, 'Unhandled error');
  fail(res, env.isProd ? 'Internal server error' : String(err), 500);
}
