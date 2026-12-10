export interface MediaRef {
  _id: string;
  url: string;
  alt?: string;
}

export interface SocialItem {
  label: string;
  url: string;
  icon?: string;
}

export interface Profile {
  _id?: string;
  fullName: string;
  headline: string;
  subheadline?: string;
  bioShort?: string;
  bioParagraphs?: string[];
  location: string;
  timezone: string;
  openForWork: boolean;
  availabilityLabel?: string;
  email: string;
  avatarMediaId?: string | null;
  avatar?: MediaRef | null;
  heroImageMediaId?: string | null;
  heroImage?: MediaRef | null;
  socials?: SocialItem[];
  updatedAt?: string;
}

export interface ProjectItem {
  _id?: string;
  title: string;
  slug: string;
  summary?: string;
  category: string;
  year?: number;
  featured?: boolean;
  stack?: string[];
  liveUrl?: string;
  repoUrl?: string;
  cover?: MediaRef | null;
  gallery?: MediaRef[];
  caseStudy?: string;
  status?: string;
}

export interface SkillItem {
  _id?: string;
  name: string;
  category?: string;
  level?: string;
  marquee?: boolean;
  order?: number;
}

export interface ExperienceItem {
  _id?: string;
  company: string;
  role: string;
  period: string;
  location?: string;
  summary?: string;
  highlights?: string[];
}

export interface EducationItem {
  _id?: string;
  institution: string;
  degree: string;
  period: string;
  description?: string;
}

export interface ApiEnvelope<T = unknown> {
  data: T;
  error: {
    code: string;
    message: string;
    details?: unknown;
  } | null;
  meta?: Record<string, unknown>;
}
