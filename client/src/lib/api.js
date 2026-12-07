const API_BASE = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api';

export class ApiError extends Error {
  constructor(message, { status = 500, code = 'INTERNAL_ERROR', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest(path, options = {}) {
  const { body, headers = {}, ...rest } = options;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: body && !isFormData && typeof body !== 'string' ? JSON.stringify(body) : body,
    ...rest,
  });

  const payload = await response.json().catch(() => ({
    data: null,
    error: { code: 'INVALID_RESPONSE', message: 'Invalid JSON response from server' },
  }));

  if (!response.ok || payload.error) {
    throw new ApiError(payload.error?.message || 'Request failed', {
      status: response.status,
      code: payload.error?.code || 'REQUEST_FAILED',
      details: payload.error?.details || null,
    });
  }

  return payload;
}
