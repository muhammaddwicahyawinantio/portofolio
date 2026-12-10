import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from './api.js';

export const ADMIN_ME_KEY = ['admin', 'me'];

export function useAdminAuth() {
  const queryClient = useQueryClient();

  const meQuery = useQuery({
    queryKey: ADMIN_ME_KEY,
    queryFn: async () => {
      const res = await adminApi.me();
      return res.data.user;
    },
    retry: false,
    staleTime: 5 * 60_000,
  });

  const loginMutation = useMutation({
    mutationFn: (credentials: Record<string, unknown>) => adminApi.login(credentials),
    onSuccess: (res) => {
      queryClient.setQueryData(ADMIN_ME_KEY, res.data.user);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: () => adminApi.logout(),
    onSuccess: () => {
      queryClient.setQueryData(ADMIN_ME_KEY, null);
      queryClient.removeQueries({ queryKey: ['admin'] });
    },
  });

  return {
    user: meQuery.data || null,
    isLoading: meQuery.isLoading,
    isAuthenticated: Boolean(meQuery.data),
    login: loginMutation.mutateAsync,
    isLoggingIn: loginMutation.isPending,
    logout: logoutMutation.mutateAsync,
  };
}
