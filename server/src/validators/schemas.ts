import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const dateOnlyRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeHHMMRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const objectIdSchema = z.string().regex(objectIdRegex, 'Invalid ObjectId');
export const idParamsSchema = z.object({ id: objectIdSchema });
export const slugParamsSchema = z.object({ slug: z.string().min(1).max(160) });

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export const projectCreateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  slug: z.string().trim().toLowerCase().regex(slugRegex).optional(),
  summary: z.string().trim().min(5).max(300),
  content: z.string().max(20_000).optional().default(''),
  category: z.enum(['web-app', 'landing', '3d', 'dashboard', 'other']).default('web-app'),
  coverMediaId: objectIdSchema.nullable().optional(),
  galleryMediaIds: z.array(objectIdSchema).max(12).optional().default([]),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional().default([]),
  stack: z.array(z.string().trim().min(1).max(40)).max(20).optional().default([]),
  year: z.coerce.number().int().min(2015).max(2100),
  role: z.string().trim().max(100).optional().default(''),
  links: z
    .object({
      live: z.string().trim().url().or(z.literal('')).optional().default(''),
      repo: z.string().trim().url().or(z.literal('')).optional().default(''),
    })
    .optional()
    .default({ live: '', repo: '' }),
  order: z.coerce.number().int().optional().default(0),
  featured: z.boolean().optional().default(false),
  status: z.enum(['draft', 'published']).optional().default('draft'),
});

export const projectUpdateSchema = projectCreateSchema.partial();

export const experienceCreateSchema = z.object({
  role: z.string().trim().min(2).max(120),
  company: z.string().trim().min(2).max(120),
  location: z.string().trim().max(120).optional().default(''),
  periodLabel: z.string().trim().min(2).max(60),
  startDate: z.coerce.date().nullable().optional(),
  endDate: z.coerce.date().nullable().optional(),
  isCurrent: z.boolean().optional().default(false),
  summary: z.string().trim().min(5).max(300),
  description: z.string().max(4000).optional().default(''),
  stack: z.array(z.string().trim().min(1).max(40)).max(20).optional().default([]),
  order: z.coerce.number().int().optional().default(0),
  status: z.enum(['draft', 'published']).optional().default('published'),
});

export const experienceUpdateSchema = experienceCreateSchema.partial();

export const educationCreateSchema = z.object({
  institution: z.string().trim().min(2).max(140),
  title: z.string().trim().min(2).max(140),
  kind: z.enum(['degree', 'organization', 'certification']).default('degree'),
  periodLabel: z.string().trim().min(2).max(60),
  description: z.string().trim().max(500).optional().default(''),
  order: z.coerce.number().int().optional().default(0),
  status: z.enum(['draft', 'published']).optional().default('published'),
});

export const educationUpdateSchema = educationCreateSchema.partial();

export const skillCreateSchema = z.object({
  name: z.string().trim().min(1).max(60),
  group: z.enum(['frontend', 'backend', 'database', 'tools']).default('frontend'),
  level: z.enum(['core', 'proficient', 'familiar']).optional().default('proficient'),
  icon: z.string().trim().max(60).optional().default(''),
  order: z.coerce.number().int().optional().default(0),
  showInMarquee: z.boolean().optional().default(false),
});

export const skillUpdateSchema = skillCreateSchema.partial();

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  headline: z.string().trim().min(2).max(120),
  subheadline: z.string().trim().max(300).optional().default(''),
  bioShort: z.string().trim().max(500).optional().default(''),
  bioParagraphs: z.array(z.string().trim().min(1).max(1500)).max(10).optional().default([]),
  location: z.string().trim().min(2).max(120).default('Banjarmasin, ID'),
  timezone: z.string().trim().min(2).max(60).default('Asia/Makassar'),
  openForWork: z.boolean().default(true),
  availabilityLabel: z.string().trim().max(120).optional().default(''),
  email: z.string().trim().email(),
  avatarMediaId: objectIdSchema.nullable().optional(),
  heroImageMediaId: objectIdSchema.nullable().optional(),
  socials: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(60),
        url: z.string().trim().url(),
        icon: z.string().trim().max(40).optional().default(''),
      })
    )
    .max(10)
    .optional()
    .default([]),
});

export const creativeCreateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  slug: z.string().trim().toLowerCase().regex(slugRegex).optional(),
  kind: z.enum(['game', '3d', 'experiment']),
  summary: z.string().trim().max(240).optional().default(''),
  routePath: z.string().trim().min(1).max(120),
  coverMediaId: objectIdSchema.nullable().optional(),
  order: z.coerce.number().int().optional().default(0),
  status: z.enum(['draft', 'published']).optional().default('published'),
});

export const creativeUpdateSchema = creativeCreateSchema.partial();

export const contactCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  subject: z.string().trim().min(2).max(160),
  body: z.string().trim().min(10).max(3000),
});

export const messageUpdateSchema = z.object({
  isRead: z.boolean().optional(),
  status: z.enum(['new', 'replied', 'archived']).optional(),
});

export const availabilityQuerySchema = z.object({
  date: z.string().regex(dateOnlyRegex, 'Date must be YYYY-MM-DD'),
});

export const availabilityUpdateSchema = z.object({
  timezone: z.string().trim().min(2).max(60).default('Asia/Makassar'),
  slotDurationMin: z.coerce.number().int().min(15).max(120).default(30),
  bufferMin: z.coerce.number().int().min(0).max(60).default(0),
  maxDaysAhead: z.coerce.number().int().min(1).max(180).default(30),
  weeklyRules: z
    .array(
      z.object({
        dayOfWeek: z.coerce.number().int().min(0).max(6),
        enabled: z.boolean(),
        startTime: z.string().regex(timeHHMMRegex),
        endTime: z.string().regex(timeHHMMRegex),
      })
    )
    .length(7),
  blockedDates: z.array(z.string().regex(dateOnlyRegex)).optional().default([]),
});

export const bookingCreateSchema = z.object({
  start: z.string().datetime({ offset: true }),
  visitorTimezone: z.string().trim().min(2).max(60).default('Asia/Makassar'),
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  topic: z.string().trim().min(3).max(240),
});

export const bookingUpdateSchema = z.object({
  status: z.enum(['pending', 'approved', 'declined', 'cancelled']).optional(),
  meetingUrl: z.string().trim().url().or(z.literal('')).optional(),
  adminNote: z.string().trim().max(500).optional(),
});

export const knowledgeCreateSchema = z.object({
  title: z.string().trim().min(2).max(140),
  category: z.enum(['general', 'services', 'availability', 'faq', 'technical']).default('general'),
  content: z.string().trim().min(5).max(4000),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional().default([]),
  isActive: z.boolean().optional().default(true),
});

export const knowledgeUpdateSchema = knowledgeCreateSchema.partial();

export const mediaUpdateSchema = z.object({
  alt: z.string().trim().max(200),
});

export const chatRequestSchema = z.object({
  sessionId: z.string().trim().min(4).max(100),
  message: z.string().trim().min(1, 'Message cannot be empty').max(500),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(1000),
      })
    )
    .max(6)
    .optional()
    .default([]),
});
