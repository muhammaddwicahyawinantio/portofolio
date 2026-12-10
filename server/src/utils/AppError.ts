export interface AppErrorOptions {
  statusCode?: number;
  code?: string;
  details?: unknown;
}

export class AppError extends Error {
  statusCode: number;
  code: string;
  details: unknown;

  constructor(
    message: string,
    { statusCode = 500, code = 'INTERNAL_ERROR', details = null }: AppErrorOptions = {}
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}
