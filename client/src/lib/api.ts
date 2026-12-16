import type { ApiEnvelope } from '../types/domain.ts';
import { absolutize } from './absolutize.ts';

const API_BASE = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api';

export class ApiError extends Error {
  status: number;
  code: string;
  details: unknown;

  constructor(
    message: string,
    { status = 500, code = 'INTERNAL_ERROR', details = null }: { status?: number; code?: string; details?: unknown } = {}
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 15_000;

export async function apiRequest<T = any>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<ApiEnvelope<T>> {
  const { body, headers = {}, timeoutMs = DEFAULT_TIMEOUT_MS, signal, ...rest } = options;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const controller = !signal && typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      credentials: 'include',
      headers: {
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
        ...headers,
      },
      body: body && !isFormData && typeof body !== 'string' ? JSON.stringify(body) : (body as BodyInit | undefined),
      signal: signal ?? controller?.signal,
      ...rest,
    });
  } finally {
    if (timer) clearTimeout(timer);
  }

  const payload = (await response.json().catch(() => ({
    data: null,
    error: { code: 'INVALID_RESPONSE', message: 'Invalid JSON response from server' },
  }))) as ApiEnvelope<T>;

  if (!response.ok || payload.error) {
    throw new ApiError(payload.error?.message || 'Request failed', {
      status: response.status,
      code: payload.error?.code || 'REQUEST_FAILED',
      details: payload.error?.details || null,
    });
  }

  // Hanya request GET yang path upload-nya diubah jadi URL absolut ke API.
  // POST/PUT tidak disentuh supaya database tetap menyimpan path relatif.
  const method = (rest.method ?? 'GET').toUpperCase();
  return method === 'GET' ? { ...payload, data: absolutize(payload.data) } : payload;
}