import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env, allowedOrigins } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export const SESSION_COOKIE_NAME = 'pdwi_session';

interface JwtSessionPayload {
  sub: string;
  email: string;
  name?: string;
  role: string;
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  if (!token) {
    return next(new AppError('Authentication required', { statusCode: 401, code: 'UNAUTHORIZED' }));
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as JwtSessionPayload;
    req.user = {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      role: payload.role,
    };
    return next();
  } catch {
    return next(new AppError('Invalid or expired session', { statusCode: 401, code: 'UNAUTHORIZED' }));
  }
}

export function requireOwner(req: Request, _res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'owner') {
    return next(new AppError('Forbidden', { statusCode: 403, code: 'FORBIDDEN' }));
  }
  return next();
}

/**
 * CSRF defense-in-depth for cookie-authenticated mutations.
 */
export function verifyAdminOrigin(req: Request, _res: Response, next: NextFunction) {
  if (env.NODE_ENV === 'test' || ['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  const origin = req.headers.origin;
  if (origin && !allowedOrigins.includes(origin)) {
    return next(new AppError('Forbidden origin', { statusCode: 403, code: 'FORBIDDEN' }));
  }

  return next();
}
