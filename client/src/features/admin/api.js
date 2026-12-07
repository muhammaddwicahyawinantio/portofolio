import { apiRequest } from '../../lib/api.js';

function buildQuery(params = {}) {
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
  login: (body) => apiRequest('/auth/login', { method: 'POST', body }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),

  // Overview
  overview: () => apiRequest('/admin/overview'),

  // Generic resource helpers
  list: (resource, params) => apiRequest(`/admin/${resource}${buildQuery(params)}`),
  getById: (resource, id) => apiRequest(`/admin/${resource}/${id}`),
  create: (resource, body) => apiRequest(`/admin/${resource}`, { method: 'POST', body }),
  update: (resource, id, body) =>
    apiRequest(`/admin/${resource}/${id}`, { method: 'PATCH', body }),
  remove: (resource, id) => apiRequest(`/admin/${resource}/${id}`, { method: 'DELETE' }),

  // Singletons
  getProfile: () => apiRequest('/admin/profile'),
  putProfile: (body) => apiRequest('/admin/profile', { method: 'PUT', body }),
  getAvailability: () => apiRequest('/admin/availability'),
  putAvailability: (body) => apiRequest('/admin/availability', { method: 'PUT', body }),

  // Media upload
  uploadMedia: (file, alt = '') => {
    const form = new FormData();
    form.append('file', file);
    if (alt) form.append('alt', alt);
    return apiRequest('/admin/media', { method: 'POST', body: form });
  },

  // Bulk chatlog clear
  clearChatLogs: () => apiRequest('/admin/chatlogs', { method: 'DELETE' }),
};
