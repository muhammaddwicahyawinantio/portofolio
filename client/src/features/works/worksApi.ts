import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../lib/api.js';
import type { WorkItem } from './types.js';

export async function fetchPublicWorks(params?: {
  featured?: boolean;
  limit?: number;
}): Promise<WorkItem[]> {
  const sp = new URLSearchParams();
  if (params?.featured) sp.set('featured', 'true');
  if (params?.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  const res = await apiRequest<WorkItem[]>(`/works${qs ? `?${qs}` : ''}`);
  return res.data ?? [];
}

export async function fetchPublicWorkBySlug(slug: string): Promise<WorkItem> {
  const res = await apiRequest<WorkItem>(`/works/${encodeURIComponent(slug)}`);
  return res.data;
}

export function usePublicWorks(params?: { featured?: boolean; limit?: number }) {
  return useQuery({
    queryKey: ['public', 'works', params ?? {}],
    queryFn: () => fetchPublicWorks(params),
    retry: false,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
}

export function usePublicWorkBySlug(slug?: string) {
  return useQuery({
    queryKey: ['public', 'works', 'detail', slug ?? ''],
    queryFn: () => fetchPublicWorkBySlug(slug!),
    enabled: Boolean(slug),
    retry: false,
    staleTime: 30_000,
  });
}
