import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../lib/api.js';

export function usePublicProfile() {
  return useQuery({
    queryKey: ['public', 'profile'],
    queryFn: async () => (await apiRequest('/profile')).data,
    retry: false,
    staleTime: 5 * 60_000,
  });
}

export function usePublicExperiences() {
  return useQuery({
    queryKey: ['public', 'experiences'],
    queryFn: async () => (await apiRequest('/experiences')).data,
    retry: false,
    staleTime: 5 * 60_000,
  });
}

export function usePublicEducation() {
  return useQuery({
    queryKey: ['public', 'education'],
    queryFn: async () => (await apiRequest('/education')).data,
    retry: false,
    staleTime: 5 * 60_000,
  });
}

export function usePublicSkills() {
  return useQuery({
    queryKey: ['public', 'skills'],
    queryFn: async () => (await apiRequest('/skills')).data,
    retry: false,
    staleTime: 5 * 60_000,
  });
}
