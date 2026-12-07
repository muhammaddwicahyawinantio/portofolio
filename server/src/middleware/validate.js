import { AppError } from '../utils/AppError.js';

export function validate({ body, query, params } = {}) {
  return function validateMiddleware(req, _res, next) {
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
      if (err?.name === 'ZodError') {
        const details = (err.issues || []).map((issue) => ({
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
