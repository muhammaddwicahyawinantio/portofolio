import { apiRequest } from '../../lib/api.js';
import type { ApiEnvelope, Asset3D, Track } from '../../types/domain.ts';
import type { WorkImage, WorkItem } from '../works/types.ts';

export type AnalyticsRange = '7d' | '28d' | '90d';

export interface AnalyticsMetricDelta {
  value: number;
  delta: number;
}

export interface AnalyticsSummaryResponse {
  configured: boolean;
  range: AnalyticsRange;
  metrics: {
    activeUsers: AnalyticsMetricDelta;
    sessions: AnalyticsMetricDelta;
    screenPageViews: AnalyticsMetricDelta;
    averageSessionDuration: AnalyticsMetricDelta;
    bounceRate: AnalyticsMetricDelta;
  } | null;
}

export interface AnalyticsTimeseriesResponse {
  configured: boolean;
  range: AnalyticsRange;
  points: Array<{ date: string; pageViews: number; activeUsers: number }>;
}

export interface AnalyticsTopPagesResponse {
  configured: boolean;
  range: AnalyticsRange;
  pages: Array<{ pagePath: string; views: number }>;
}

export interface AnalyticsCountriesResponse {
  configured: boolean;
  range: AnalyticsRange;
  countries: Array<{ country: string; activeUsers: number }>;
}

export interface AnalyticsRealtimeResponse {
  configured: boolean;
  activeUsers: number;
}

const API_BASE = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api';

function buildQuery(params: Record<string, unknown> = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      sp.set(k, String(v));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const adminApi = {
  // Auth
  me: () => apiRequest('/auth/me'),
  login: (body: Record<string, unknown>) => apiRequest('/auth/login', { method: 'POST', body }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),

  // Overview
  overview: () => apiRequest('/admin/overview'),

  // Google Analytics 4
  analyticsSummary: (range: AnalyticsRange) =>
    apiRequest<AnalyticsSummaryResponse>(`/admin/analytics/summary?range=${range}`),
  analyticsTimeseries: (range: AnalyticsRange) =>
    apiRequest<AnalyticsTimeseriesResponse>(`/admin/analytics/timeseries?range=${range}`),
  analyticsTopPages: (range: AnalyticsRange) =>
    apiRequest<AnalyticsTopPagesResponse>(`/admin/analytics/top-pages?range=${range}`),
  analyticsCountries: (range: AnalyticsRange) =>
    apiRequest<AnalyticsCountriesResponse>(`/admin/analytics/countries?range=${range}`),
  analyticsRealtime: () => apiRequest<AnalyticsRealtimeResponse>('/admin/analytics/realtime'),

  // Generic resource helpers
  list: (resource: string, params?: Record<string, unknown>) =>
    apiRequest(`/admin/${resource}${buildQuery(params)}`),
  getById: (resource: string, id: string) => apiRequest(`/admin/${resource}/${id}`),
  create: (resource: string, body: Record<string, unknown>) =>
    apiRequest(`/admin/${resource}`, { method: 'POST', body }),
  update: (resource: string, id: string, body: Record<string, unknown>) =>
    apiRequest(`/admin/${resource}/${id}`, { method: 'PATCH', body }),
  remove: (resource: string, id: string) => apiRequest(`/admin/${resource}/${id}`, { method: 'DELETE' }),

  // Singletons
  getProfile: () => apiRequest('/admin/profile'),
  putProfile: (body: Record<string, unknown>) => apiRequest('/admin/profile', { method: 'PUT', body }),
  setIndonesianEnabled: (idEnabled: boolean) =>
    apiRequest('/admin/profile/language', { method: 'PATCH', body: { idEnabled } }),
  uploadProfileCv: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return apiRequest('/admin/profile/cv', { method: 'POST', body: form });
  },
  deleteProfileCv: () => apiRequest('/admin/profile/cv', { method: 'DELETE' }),
  getAvailability: () => apiRequest('/admin/availability'),
  putAvailability: (body: Record<string, unknown>) =>
    apiRequest('/admin/availability', { method: 'PUT', body }),

  // Media upload
  uploadMedia: (file: File, alt = '') => {
    const form = new FormData();
    form.append('file', file);
    if (alt) form.append('alt', alt);
    return apiRequest('/admin/media', { method: 'POST', body: form });
  },

  // Chat sessions & logs
  listChatSessions: (params?: {
    page?: number;
    limit?: number;
    q?: string;
    country?: string;
    usedKnowledge?: string;
    date?: string;
  }) => apiRequest(`/admin/chat-sessions${buildQuery(params)}`),
  getChatSessionDetail: (sessionId: string) =>
    apiRequest(`/admin/chat-sessions/${encodeURIComponent(sessionId)}`),
  deleteChatSession: (sessionId: string) =>
    apiRequest(`/admin/chat-sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE' }),
  clearChatSessions: () => apiRequest('/admin/chat-sessions', { method: 'DELETE' }),

  // 3D Assets
  listAssets3D: () => apiRequest<Asset3D[]>('/admin/assets-3d'),
  createAsset3D: (body: Record<string, unknown>) =>
    apiRequest<Asset3D>('/admin/assets-3d', { method: 'POST', body }),
  updateAsset3D: (id: string, body: Record<string, unknown>) =>
    apiRequest<Asset3D>(`/admin/assets-3d/${id}`, { method: 'PATCH', body }),
  reorderAssets3D: (ids: string[]) =>
    apiRequest<Asset3D[]>('/admin/assets-3d/reorder', { method: 'PATCH', body: { ids } }),
  deleteAsset3D: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/admin/assets-3d/${id}`, { method: 'DELETE' }),
  uploadAsset3DPoster: (id: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return apiRequest<Asset3D>(`/admin/assets-3d/${id}/poster`, { method: 'POST', body: form });
  },
  uploadAsset3DGlb: (
    id: string,
    file: File,
    onProgress?: (percent: number) => void
  ): Promise<ApiEnvelope<Asset3D>> =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_BASE}/admin/assets-3d/${id}/glb`);
      xhr.withCredentials = true;

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && onProgress) {
          onProgress(Math.min(100, Math.round((evt.loaded / evt.total) * 100)));
        }
      };

      xhr.onload = () => {
        try {
          const payload = JSON.parse(xhr.responseText || '{}') as ApiEnvelope<Asset3D>;
          if (xhr.status >= 200 && xhr.status < 300 && !payload.error) {
            resolve(payload);
          } else {
            reject(new Error(payload.error?.message || `Upload failed (${xhr.status})`));
          }
        } catch {
          reject(new Error('Invalid server response during GLB upload'));
        }
      };

      xhr.onerror = () => reject(new Error('Network error during GLB upload'));

      const form = new FormData();
      form.append('file', file);
      xhr.send(form);
    }),

  // Work Music Tracks
  listTracks: () => apiRequest<Track[]>('/admin/tracks'),
  createTrack: (body: { title: string; artist: string; published?: boolean }) =>
    apiRequest<Track>('/admin/tracks', { method: 'POST', body }),
  updateTrack: (id: string, body: { title?: string; artist?: string; published?: boolean }) =>
    apiRequest<Track>(`/admin/tracks/${id}`, { method: 'PATCH', body }),
  reorderTracks: (ids: string[]) =>
    apiRequest<Track[]>('/admin/tracks/reorder', { method: 'PATCH', body: { ids } }),
  deleteTrack: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/admin/tracks/${id}`, { method: 'DELETE' }),
  uploadTrackThumbnail: (id: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return apiRequest<Track>(`/admin/tracks/${id}/thumbnail`, { method: 'POST', body: form });
  },
  uploadTrackAudio: (
    id: string,
    file: File,
    onProgress?: (percent: number) => void
  ): Promise<ApiEnvelope<Track>> =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_BASE}/admin/tracks/${id}/audio`);
      xhr.withCredentials = true;

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && onProgress) {
          onProgress(Math.min(100, Math.round((evt.loaded / evt.total) * 100)));
        }
      };

      xhr.onload = () => {
        try {
          const payload = JSON.parse(xhr.responseText || '{}') as ApiEnvelope<Track>;
          if (xhr.status >= 200 && xhr.status < 300 && !payload.error) {
            resolve(payload);
          } else {
            reject(new Error(payload.error?.message || `Upload failed (${xhr.status})`));
          }
        } catch {
          reject(new Error('Invalid server response during MP3 upload'));
        }
      };

      xhr.onerror = () => reject(new Error('Network error during MP3 upload'));

      const form = new FormData();
      form.append('file', file);
      xhr.send(form);
    }),

  listWorks: (params?: { q?: string; category?: string }) => {
    const sp = new URLSearchParams();
    if (params?.q) sp.set('q', params.q);
    if (params?.category && params.category !== 'all') sp.set('category', params.category);
    const qs = sp.toString();
    return apiRequest<WorkItem[]>(`/admin/works${qs ? `?${qs}` : ''}`);
  },
  createWork: (payload: Record<string, unknown>) =>
    apiRequest<WorkItem>('/admin/works', { method: 'POST', body: JSON.stringify(payload) }),
  updateWork: (id: string, payload: Record<string, unknown>) =>
    apiRequest<WorkItem>(`/admin/works/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteWork: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/admin/works/${id}`, { method: 'DELETE' }),
  reorderWorks: (items: Array<{ id: string; order: number }>) =>
    apiRequest<WorkItem[]>('/admin/works/reorder', {
      method: 'PATCH',
      body: JSON.stringify(items),
    }),
  publishWork: (id: string, published: boolean) =>
    apiRequest<WorkItem>(`/admin/works/${id}/publish`, {
      method: 'PATCH',
      body: JSON.stringify({ published }),
    }),
  uploadWorkImage: (file: File, alt = '') => {
    const form = new FormData();
    form.append('file', file);
    if (alt) form.append('alt', alt);
    return apiRequest<WorkImage>('/admin/works/upload', { method: 'POST', body: form });
  },
};
