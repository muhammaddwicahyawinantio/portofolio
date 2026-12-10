import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';

export interface ValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

export function validate({ body, query, params }: ValidationSchemas = {}) {
  return function validateMiddleware(req: Request, _res: Response, next: NextFunction) {
    req.validated = {};

    try {
      if (params) {
        req.validated.params = params.parse(req.params);
      }
      if (query) {
        req.validated.query = query.parse(req.query);
      }
      if (body) {
        req.validated.body = body.parse(req.body);
      }
      return next();
    } catch (err) {
      if (err instanceof ZodError) {
        const details = err.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        }));
        return next(
          new AppError('Invalid request payload', {
            statusCode: 400,
            code: 'VALIDATION_ERROR',
            details,
          })
        );
      }
      return next(err);
    }
  };
}
