import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../lib/api.js';
import type { Profile, ProjectItem, SkillItem } from '../../types/domain.ts';
import type { WorkItem } from '../works/types.ts';

export const FALLBACK_PROFILE: Profile = {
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
    queryFn: async () => (await apiRequest<Profile>('/profile')).data,
    retry: false,
    staleTime: 15_000,
    refetchOnWindowFocus: true,
  });
}

export function useFeaturedProjects() {
  return useQuery({
    queryKey: ['public', 'projects', { limit: 12 }],
    queryFn: async () => (await apiRequest<ProjectItem[]>('/projects?limit=12')).data,
    retry: false,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
}

export function useFeaturedWorks() {
  return useQuery({
    queryKey: ['public', 'works', { featured: true, limit: 5 }],
    queryFn: async () => (await apiRequest<WorkItem[]>('/works?featured=true&limit=5')).data ?? [],
    retry: false,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
}

export interface CreativeApiItem {
  _id?: string;
  title: string;
  slug: string;
  kind: 'game' | '3d' | 'experiment';
  summary?: string;
  routePath: string;
  thumbnailUrl?: string;
  coverMediaId?: { _id?: string; url?: string; alt?: string } | null;
}

export function useCreativeItems() {
  return useQuery({
    queryKey: ['public', 'creative'],
    queryFn: async () => (await apiRequest<CreativeApiItem[]>('/creative')).data,
    retry: false,
    staleTime: 60_000,
  });
}

export function useMarqueeSkills() {
  return useQuery({
    queryKey: ['public', 'skills', { marquee: true }],
    queryFn: async () => (await apiRequest<SkillItem[]>('/skills?marquee=true')).data,
    retry: false,
    staleTime: 5 * 60_000,
  });
}
