import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

function createLimiter({
  windowMs,
  max,
  message,
}: {
  windowMs: number;
  max: number;
  message: string;
}) {
  return rateLimit({
    windowMs,
    max: env.NODE_ENV === 'test' ? 10_000 : max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        data: null,
        error: {
          code: 'RATE_LIMITED',
          message,
        },
      });
    },
  });
}

export const globalApiLimiter = createLimiter({
  windowMs: 60 * 1000,
  max: 120,
  message: 'Too many requests, please try again shortly.',
});

export const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many login attempts. Please wait 15 minutes.',
});

export const submissionLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many submissions. Please try again later.',
});

export const chatLimiter = createLimiter({
  windowMs: 10 * 60 * 1000,
  max: 15,
  message: 'Chat rate limit reached. Please wait a few minutes.',
});
