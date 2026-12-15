import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const dateOnlyRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeHHMMRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const objectIdSchema = z.string().regex(objectIdRegex, 'Invalid ObjectId');
export const idParamsSchema = z.object({ id: objectIdSchema });
export const slugParamsSchema = z.object({ slug: z.string().min(1).max(160) });

function localizedText(minLen: number, maxLen: number) {
  const str = z.string().trim().min(minLen).max(maxLen);
  const optStr = z.string().trim().max(maxLen).optional().default('');
  return z.union([
    str,
    z.object({
      en: str,
      id: optStr,
    }),
  ]);
}

function optionalLocalizedText(maxLen: number) {
  const str = z.string().trim().max(maxLen);
  return z.union([
    str,
    z.object({
      en: str.optional().default(''),
      id: str.optional().default(''),
    }),
  ]);
}

function localizedStringArray(maxItemLen: number, maxItems: number) {
  const arr = z.array(z.string().trim().min(1).max(maxItemLen)).max(maxItems);
  const optArr = z.array(z.string().trim().max(maxItemLen)).max(maxItems).optional().default([]);
  return z.union([
    arr,
    z.object({
      en: arr,
      id: optArr,
    }),
  ]);
}

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export const projectCreateSchema = z.object({
  title: localizedText(2, 120),
  slug: z.string().trim().toLowerCase().regex(slugRegex).optional(),
  summary: localizedText(5, 300),
  content: optionalLocalizedText(20_000).optional().default(''),
  category: z.enum(['web-app', 'landing', '3d', 'dashboard', 'other']).default('web-app'),
  coverMediaId: objectIdSchema.nullable().optional(),
  galleryMediaIds: z.array(objectIdSchema).max(12).optional().default([]),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional().default([]),
  stack: z.array(z.string().trim().min(1).max(40)).max(20).optional().default([]),
  year: z.coerce.number().int().min(2015).max(2100),
  role: optionalLocalizedText(100).optional().default(''),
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
  role: localizedText(2, 120),
  company: z.string().trim().min(2).max(120),
  location: z.string().trim().max(120).optional().default(''),
  periodLabel: z.string().trim().min(2).max(60),
  startDate: z.coerce.date().nullable().optional(),
  endDate: z.coerce.date().nullable().optional(),
  isCurrent: z.boolean().optional().default(false),
  summary: localizedText(5, 300),
  description: optionalLocalizedText(4000).optional().default(''),
  stack: z.array(z.string().trim().min(1).max(40)).max(20).optional().default([]),
  order: z.coerce.number().int().optional().default(0),
  status: z.enum(['draft', 'published']).optional().default('published'),
});

export const experienceUpdateSchema = experienceCreateSchema.partial();

export const educationCreateSchema = z.object({
  institution: z.string().trim().min(2).max(140),
  title: localizedText(2, 140),
  kind: z.enum(['degree', 'organization', 'certification']).default('degree'),
  periodLabel: z.string().trim().min(2).max(60),
  description: optionalLocalizedText(500).optional().default(''),
  order: z.coerce.number().int().optional().default(0),
  status: z.enum(['draft', 'published']).optional().default('published'),
});

export const educationUpdateSchema = educationCreateSchema.partial();

export const skillCreateSchema = z.object({
  name: z.string().trim().min(1).max(60),
  group: z.enum(['frontend', 'backend', 'database', 'tools']).default('frontend'),
  level: z.enum(['core', 'proficient', 'familiar']).optional().default('proficient'),
  icon: z.string().trim().max(300).optional().default(''),
  order: z.coerce.number().int().optional().default(0),
  showInMarquee: z.boolean().optional().default(false),
});

export const skillUpdateSchema = skillCreateSchema.partial();

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  headline: localizedText(2, 120),
  subheadline: optionalLocalizedText(300).optional().default(''),
  bioShort: optionalLocalizedText(500).optional().default(''),
  bioParagraphs: localizedStringArray(1500, 10).optional().default([]),
  location: z.string().trim().min(2).max(120).default('Banjarmasin, ID'),
  timezone: z.string().trim().min(2).max(60).default('Asia/Makassar'),
  openForWork: z.boolean().default(true),
  idEnabled: z.boolean().optional().default(true),
  availabilityLabel: optionalLocalizedText(120).optional().default(''),
  email: z.string().trim().email(),
  avatarMediaId: objectIdSchema.nullable().optional(),
  heroImageMediaId: objectIdSchema.nullable().optional(),
  aboutBackImageMediaId: objectIdSchema.nullable().optional(),
  setupImageMediaId: objectIdSchema.nullable().optional(),
  setupDevices: z.array(z.string().trim().min(1).max(200)).max(20).optional().default([]),
  cvUrl: z.string().trim().max(300).optional().default(''),
  cvFileName: z.string().trim().max(200).optional().default(''),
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
  title: localizedText(2, 120),
  slug: z.string().trim().toLowerCase().regex(slugRegex).optional(),
  kind: z.enum(['game', '3d', 'experiment']),
  summary: optionalLocalizedText(240).optional().default(''),
  routePath: z.string().trim().min(1).max(120),
  thumbnailUrl: z.string().trim().max(500).optional().default(''),
  coverMediaId: objectIdSchema.nullable().optional(),
  order: z.coerce.number().int().optional().default(0),
  status: z.enum(['draft', 'published']).optional().default('published'),
});

export const creativeUpdateSchema = creativeCreateSchema.partial();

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
  start: z.string().datetime({ offset: true }).nullable().optional(),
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

const knowledgeBaseSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(slugRegex).optional().or(z.literal('')),
  title: z.string().trim().max(140).optional().default(''),
  titleEn: z.string().trim().max(140).optional().default(''),
  titleId: z.string().trim().max(140).optional().default(''),
  category: z
    .enum([
      'general',
      'services',
      'availability',
      'faq',
      'technical',
      'profile',
      'expertise',
      'skills',
      'pricing',
      'projects',
      'experience',
      'education',
      'process',
    ])
    .default('general'),
  content: z.string().trim().max(4000).optional().default(''),
  contentEn: z.string().trim().max(4000).optional().default(''),
  contentId: z.string().trim().max(4000).optional().default(''),
  keywords: z.string().trim().max(500).optional().default(''),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional().default([]),
  isActive: z.boolean().optional().default(true),
});

export const knowledgeCreateSchema = knowledgeBaseSchema
  .refine(
    (d) => Boolean(d.titleEn.trim() || d.titleId.trim() || d.title.trim()),
    { message: 'At least one title (EN or ID) is required', path: ['titleEn'] }
  )
  .refine(
    (d) => Boolean(d.contentEn.trim() || d.contentId.trim() || d.content.trim()),
    { message: 'At least one content (EN or ID) is required', path: ['contentEn'] }
  );

export const knowledgeUpdateSchema = knowledgeBaseSchema.partial();

export const mediaUpdateSchema = z.object({
  alt: z.string().trim().max(200),
});

export const asset3DCreateSchema = z.object({
  title: localizedText(2, 140),
  slug: z.string().trim().min(2).max(160).optional(),
  description: optionalLocalizedText(1000).optional().default(''),
  category: localizedText(1, 60).default('Props'),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional().default([]),
  order: z.number().int().min(0).optional().default(0),
  published: z.boolean().optional().default(true),
});

export const asset3DUpdateSchema = asset3DCreateSchema.partial();

export const asset3DReorderSchema = z.object({
  ids: z.array(z.string().regex(/^[a-f\d]{24}$/i, 'Invalid object id')).min(1).max(200),
});

export const trackCreateSchema = z.object({
  title: z.string().trim().min(1).max(140),
  artist: z.string().trim().min(1).max(140),
  order: z.number().int().min(0).optional().default(0),
  published: z.boolean().optional().default(true),
});

export const trackUpdateSchema = trackCreateSchema.partial();

export const trackReorderSchema = z.object({
  ids: z.array(z.string().regex(/^[a-f\d]{24}$/i, 'Invalid object id')).min(1).max(200),
});

export const chatRequestSchema = z.object({
  sessionId: z.string().trim().min(4).max(100),
  message: z.string().trim().min(1, 'Message cannot be empty').max(500),
  lang: z.enum(['en', 'id']).optional(),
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

const workUrlOptional = z
  .union([
    z.string().trim().url('Must be a valid URL'),
    z.string().trim().regex(/^\//, 'Must be a valid URL or path'),
    z.literal(''),
    z.literal('#'),
  ])
  .optional()
  .default('');

export const workImageSchema = z.object({
  url: z.string().trim().min(1, 'Image URL is required'),
  publicId: z.string().trim().optional().default(''),
  width: z.number().int().min(1).optional().default(1920),
  height: z.number().int().min(1).optional().default(1200),
  alt: z.string().trim().max(200).optional().default(''),
});

export const workCreateSchema = z.object({
  title: localizedText(1, 80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase alphanumeric with hyphens')
    .optional()
    .or(z.literal('')),
  category: localizedText(1, 60),
  year: z.union([z.string().trim().min(1).max(16), z.number().int().min(1990).max(2100)]).transform(String),
  shortDescription: optionalLocalizedText(80).optional().default(''),
  description: optionalLocalizedText(2000).optional().default(''),
  image: workImageSchema,
  tone: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Tone must be a valid hex color (e.g. #cfcfcf)')
    .optional()
    .default('#cfcfcf'),
  stack: z.array(z.string().trim().min(1).max(40)).max(20).optional().default([]),
  liveUrl: workUrlOptional,
  repoUrl: workUrlOptional,
  featured: z.boolean().optional().default(false),
  published: z.boolean().optional().default(true),
  order: z.number().int().min(0).optional(),
});

export const workUpdateSchema = workCreateSchema.partial();

export const workReorderSchema = z
  .array(
    z.object({
      id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid object id'),
      order: z.number().int().min(0),
    })
  )
  .min(1)
  .max(200);

export const workPublishSchema = z.object({
  published: z.boolean(),
});

export const analyticsRangeQuerySchema = z.object({
  range: z.enum(['7d', '28d', '90d']).default('7d'),
});

export const profileLanguageSchema = z.object({
  idEnabled: z.boolean(),
});
