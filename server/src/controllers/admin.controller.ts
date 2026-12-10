import {
  Experience,
  Education,
  Skill,
  CreativeItem,
  Message,
  KnowledgeDoc,
  ChatLog,
} from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { slugify } from '../utils/slugify.js';
import { createCrudService } from '../services/crud.service.js';
import { getOverviewStats } from '../services/overview.service.js';
import {
  listAdminProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
} from '../services/project.service.js';
import { getPublicProfile, upsertProfile } from '../services/profile.service.js';
import {
  getAvailabilityConfig,
  upsertAvailabilityConfig,
  listBookings,
  updateBooking,
  deleteBooking,
} from '../services/booking.service.js';
import {
  uploadImage,
  listMedia,
  updateMedia,
  deleteMedia,
} from '../services/media.service.js';

const experienceService = createCrudService(Experience, {
  searchFields: ['role', 'company', 'summary'],
});
const educationService = createCrudService(Education, {
  searchFields: ['institution', 'title', 'description'],
});
const skillService = createCrudService(Skill, {
  searchFields: ['name', 'group'],
  defaultSort: { group: 1, order: 1 },
});
const creativeService = createCrudService(CreativeItem, {
  searchFields: ['title', 'slug', 'summary'],
});
const messageService = createCrudService(Message, {
  searchFields: ['name', 'email', 'subject', 'body'],
  defaultSort: { createdAt: -1 },
});
const knowledgeService = createCrudService(KnowledgeDoc, {
  searchFields: ['title', 'content', 'tags'],
  defaultSort: { updatedAt: -1 },
});
const chatLogService = createCrudService(ChatLog, {
  searchFields: ['userMessage', 'assistantReply', 'sessionId'],
  defaultSort: { createdAt: -1 },
});

function buildCrudControllers(
  service: ReturnType<typeof createCrudService>,
  { autoSlugField }: { autoSlugField?: string } = {}
) {
  return {
    list: asyncHandler(async (req, res) => {
      const result = await service.list(req.query);
      res.status(200).json({ ...result, error: null });
    }),
    create: asyncHandler(async (req, res) => {
      const body: Record<string, unknown> = { ...req.validated?.body };
      if (autoSlugField && !body.slug && body[autoSlugField]) {
        body.slug = slugify(body[autoSlugField]);
      }
      const data = await service.create(body);
      res.status(201).json({ data, error: null });
    }),
    update: asyncHandler(async (req, res) => {
      const data = await service.update(req.validated?.params.id, req.validated?.body);
      res.status(200).json({ data, error: null });
    }),
    remove: asyncHandler(async (req, res) => {
      const data = await service.remove(req.validated?.params.id);
      res.status(200).json({ data, error: null });
    }),
  };
}

export const overview = asyncHandler(async (_req, res) => {
  const data = await getOverviewStats();
  res.status(200).json({ data, error: null });
});

export const projects = {
  list: asyncHandler(async (req, res) => {
    const result = await listAdminProjects(req.query);
    res.status(200).json({ ...result, error: null });
  }),
  getById: asyncHandler(async (req, res) => {
    const data = await getProjectById(req.validated.params.id);
    res.status(200).json({ data, error: null });
  }),
  create: asyncHandler(async (req, res) => {
    const data = await createProject(req.validated.body);
    res.status(201).json({ data, error: null });
  }),
  update: asyncHandler(async (req, res) => {
    const data = await updateProject(req.validated.params.id, req.validated.body);
    res.status(200).json({ data, error: null });
  }),
  remove: asyncHandler(async (req, res) => {
    const data = await deleteProject(req.validated.params.id);
    res.status(200).json({ data, error: null });
  }),
};

export const experiences = buildCrudControllers(experienceService);
export const education = buildCrudControllers(educationService);
export const skills = buildCrudControllers(skillService);
export const creative = buildCrudControllers(creativeService, { autoSlugField: 'title' });
export const messages = buildCrudControllers(messageService);
export const knowledge = buildCrudControllers(knowledgeService);

export const profile = {
  get: asyncHandler(async (_req, res) => {
    const data = await getPublicProfile();
    res.status(200).json({ data, error: null });
  }),
  put: asyncHandler(async (req, res) => {
    const data = await upsertProfile(req.validated.body);
    res.status(200).json({ data, error: null });
  }),
};

export const bookings = {
  list: asyncHandler(async (req, res) => {
    const result = await listBookings(req.query);
    res.status(200).json({ ...result, error: null });
  }),
  update: asyncHandler(async (req, res) => {
    const data = await updateBooking(req.validated.params.id, req.validated.body);
    res.status(200).json({ data, error: null });
  }),
  remove: asyncHandler(async (req, res) => {
    const data = await deleteBooking(req.validated.params.id);
    res.status(200).json({ data, error: null });
  }),
};

export const availability = {
  get: asyncHandler(async (_req, res) => {
    const data = await getAvailabilityConfig();
    res.status(200).json({ data, error: null });
  }),
  put: asyncHandler(async (req, res) => {
    const data = await upsertAvailabilityConfig(req.validated.body);
    res.status(200).json({ data, error: null });
  }),
};

export const chatlogs = {
  list: asyncHandler(async (req, res) => {
    const result = await chatLogService.list(req.query);
    res.status(200).json({ ...result, error: null });
  }),
  remove: asyncHandler(async (req, res) => {
    const data = await chatLogService.remove(req.validated.params.id);
    res.status(200).json({ data, error: null });
  }),
  bulkRemove: asyncHandler(async (req, res) => {
    const before = typeof req.query.before === 'string' ? req.query.before : null;
    const filter = before ? { createdAt: { $lt: new Date(before) } } : {};
    const result = await ChatLog.deleteMany(filter);
    res.status(200).json({ data: { deletedCount: result.deletedCount }, error: null });
  }),
};

export const media = {
  list: asyncHandler(async (req, res) => {
    const result = await listMedia(req.query);
    res.status(200).json({ ...result, error: null });
  }),
  upload: asyncHandler(async (req, res) => {
    const data = await uploadImage({
      file: req.file!,
      alt: req.body?.alt || '',
      uploadedBy: req.user?.id || null,
    });
    res.status(201).json({ data, error: null });
  }),
  update: asyncHandler(async (req, res) => {
    const data = await updateMedia(req.validated.params.id, req.validated.body);
    res.status(200).json({ data, error: null });
  }),
  remove: asyncHandler(async (req, res) => {
    const data = await deleteMedia(req.validated.params.id);
    res.status(200).json({ data, error: null });
  }),
};
