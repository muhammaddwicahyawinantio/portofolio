import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../lib/api.js';

export const FALLBACK_PROFILE = {
  fullName: 'M. Dwi Cahya Winantio',
  headline: 'Full Stack Developer',
  subheadline:
    'Building fast, considered web experiences — from Banjarmasin to wherever the project is.',
  location: 'Banjarmasin, ID',
  timezone: 'Asia/Makassar',
  openForWork: true,
  availabilityLabel: 'Available for freelance — 2026',
  email: 'hello@dwiscript.my.id',
};

export const FALLBACK_MARQUEE_SKILLS = [
  'REACT',
  'NODE.JS',
  'THREE.JS',
  'GSAP',
  'MONGODB',
  'LARAVEL',
  'TAILWIND CSS',
  'NEXT.JS',
];

export function useLandingProfile() {
  return useQuery({
    queryKey: ['public', 'profile'],
    queryFn: async () => (await apiRequest('/profile')).data,
    retry: false,
    staleTime: 5 * 60_000,
  });
}

export function useFeaturedProjects() {
  return useQuery({
    queryKey: ['public', 'projects', { featured: true }],
    queryFn: async () => (await apiRequest('/projects?featured=true&limit=6')).data,
    retry: false,
    staleTime: 60_000,
  });
}

export function useMarqueeSkills() {
  return useQuery({
    queryKey: ['public', 'skills', { marquee: true }],
    queryFn: async () => (await apiRequest('/skills?marquee=true')).data,
    retry: false,
    staleTime: 5 * 60_000,
  });
}
