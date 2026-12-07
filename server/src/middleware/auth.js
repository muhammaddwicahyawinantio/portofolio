import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export const SESSION_COOKIE_NAME = 'pdwi_session';

export function requireAuth(req, _res, next) {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  if (!token) {
    return next(new AppError('Authentication required', { statusCode: 401, code: 'UNAUTHORIZED' }));
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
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

/**
 * CSRF defense-in-depth for cookie-authenticated mutations.
 */
export function verifyAdminOrigin(req, _res, next) {
  if (env.NODE_ENV === 'test' || ['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  const origin = req.headers.origin;
  if (origin && origin !== env.CLIENT_ORIGIN) {
    return next(new AppError('Forbidden origin', { statusCode: 403, code: 'FORBIDDEN' }));
  }

  return next();
}
