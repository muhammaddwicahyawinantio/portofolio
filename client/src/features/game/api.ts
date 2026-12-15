import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../lib/api.js';
import { GAME_REGISTRY } from './config/registry.js';
import type { GameDefinition } from './types.js';

export function useGamesCatalog() {
  return useQuery({
    queryKey: ['public', 'games'],
    queryFn: async () => {
      const res = await apiRequest<GameDefinition[]>('/games');
      return res.data && res.data.length > 0 ? res.data : [...GAME_REGISTRY];
    },
    initialData: [...GAME_REGISTRY],
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    retry: false,
  });
}
