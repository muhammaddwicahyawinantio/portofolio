import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../lib/api.js';
import type { Track } from '../../types/domain.ts';

export function usePublicTracks() {
  return useQuery({
    queryKey: ['public', 'tracks'],
    queryFn: async () => {
      const res = await apiRequest<Track[]>('/tracks');
      return res.data ?? [];
    },
  });
}
