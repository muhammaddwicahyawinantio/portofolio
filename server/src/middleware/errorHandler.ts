import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

interface ServerErrorLike extends Error {
  statusCode?: number;
  code?: string | number;
  details?: unknown;
  keyPattern?: Record<string, unknown>;
}

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({
    data: null,
    error: {
      code: 'NOT_FOUND',
      message: 'Resource not found',
    },
  });
}

export function errorHandler(err: ServerErrorLike, _req: Request, res: Response, _next: NextFunction) {
  if (err?.name === 'AppError') {
    return res.status(err.statusCode || 500).json({
      data: null,
      error: {
        code: String(err.code || 'INTERNAL_ERROR'),
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }

  if (err?.name === 'CastError' || err?.code === '22P02') {
    return res.status(400).json({
      data: null,
      error: {
        code: 'INVALID_ID',
        message: 'Invalid resource identifier',
      },
    });
  }

  if (err?.code === 11000 || err?.code === '23505') {
    const isBookingSlot =
      Boolean(err.keyPattern?.start) || String(err.message || '').includes('bookings_active_slot_uidx');
    return res.status(409).json({
      data: null,
      error: {
        code: isBookingSlot ? 'SLOT_UNAVAILABLE' : 'CONFLICT',
        message: isBookingSlot
          ? 'This time slot is no longer available'
          : 'A record with this unique value already exists',
      },
    });
  }

  if (err?.code === '23503') {
    return res.status(400).json({
      data: null,
      error: {
        code: 'INVALID_REFERENCE',
        message: 'Referenced resource does not exist',
      },
    });
  }

  if (err?.name === 'MulterError') {
    return res.status(400).json({
      data: null,
      error: {
        code: 'INVALID_UPLOAD',
        message: err.message || 'Invalid file upload',
      },
    });
  }

  logger.error({ err }, 'Unhandled server error');
  return res.status(500).json({
    data: null,
    error: {
      code: 'INTERNAL_ERROR',
      message: env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
    },
  });
}
