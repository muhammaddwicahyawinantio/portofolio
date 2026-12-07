import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export function notFoundHandler(_req, res) {
  res.status(404).json({
    data: null,
    error: {
      code: 'NOT_FOUND',
      message: 'Resource not found',
    },
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.name === 'AppError') {
    return res.status(err.statusCode).json({
      data: null,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      data: null,
      error: {
        code: 'INVALID_ID',
        message: 'Invalid resource identifier',
      },
    });
  }

  if (err?.code === 11000) {
    const isBookingSlot = Boolean(err.keyPattern?.start);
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
