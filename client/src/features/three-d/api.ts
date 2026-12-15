import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../lib/api.js';
import type { Asset3D } from '../../types/domain.ts';

export function usePublicAssets3D() {
  return useQuery({
    queryKey: ['public', 'assets-3d'],
    queryFn: async () => {
      const res = await apiRequest<Asset3D[]>('/assets-3d');
      return res.data ?? [];
    },
  });
}
