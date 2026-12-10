import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../lib/api.js';

export function usePublicProjects(category = 'all') {
  const qs = category && category !== 'all' ? `?category=${encodeURIComponent(category)}&limit=50` : '?limit=50';
  return useQuery({
    queryKey: ['public', 'projects', { category }],
    queryFn: async () => (await apiRequest(`/projects${qs}`)).data,
    retry: false,
    staleTime: 60_000,
  });
}

export function useProjectBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: ['public', 'project', slug],
    queryFn: async () => (await apiRequest(`/projects/${encodeURIComponent(slug || '')}`)).data,
    enabled: Boolean(slug),
    retry: false,
  });
}
