import { asyncHandler } from '../utils/asyncHandler.js';
import { slugify } from '../utils/slugify.js';
import { createCrudRepository } from '../repositories/crud.repo.js';
import {
  mapCreativeItem,
  mapEducation,
  mapExperience,
  mapKnowledgeDoc,
  mapSkill,
} from '../repositories/mappers.js';
import { getOverviewStats } from '../services/overview.service.js';
import {
  listAdminProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
} from '../services/project.service.js';
import {
  getPublicProfile,
  removeProfileCv,
  uploadProfileCv,
  upsertProfile,
  updateProfileLanguage,
} from '../services/profile.service.js';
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
import {
  listAdminWorks,
  createWork,
  updateWork,
  deleteWork,
  reorderWorks,
  togglePublishWork,
  uploadWorkImageFile,
} from '../services/work.service.js';
import {
  listAdminAssets3D,
  createAsset3D,
  updateAsset3D,
  reorderAssets3D,
  uploadAsset3DGlb,
  uploadAsset3DPoster,
  deleteAsset3D,
} from '../services/asset3d.service.js';
import {
  listAdminTracks,
  createTrack,
  updateTrack,
  reorderTracks,
  uploadTrackAudio,
  uploadTrackCover,
  deleteTrack,
} from '../services/track.service.js';
import { invalidateCreativeCache } from '../services/creative.service.js';
import {
  deleteAllChatSessions,
  deleteChatSession,
  getChatSessionDetail,
  listChatSessions,
} from '../services/chatLogs.service.js';

const experienceService = createCrudRepository({
  table: 'experiences',
  resourceName: 'Experience',
  mapper: mapExperience,
  searchFields: ['role', 'company', 'summary'],
});
const educationService = createCrudRepository({
  table: 'education',
  resourceName: 'Education',
  mapper: mapEducation,
  searchFields: ['institution', 'title', 'description'],
});
const skillService = createCrudRepository({
  table: 'skills',
  resourceName: 'Skill',
  mapper: mapSkill,
  searchFields: ['name', 'group'],
  defaultSort: { group: 1, order: 1 },
});
const creativeService = createCrudRepository({
  table: 'creative_items',
  resourceName: 'CreativeItem',
  mapper: mapCreativeItem,
  searchFields: ['title', 'slug', 'summary'],
});
const knowledgeService = createCrudRepository({
  table: 'knowledge_docs',
  resourceName: 'KnowledgeDoc',
  mapper: mapKnowledgeDoc,
  searchFields: ['title', 'titleEn', 'titleId', 'content', 'contentEn', 'contentId', 'keywords', 'slug', 'tags'],
  defaultSort: { updatedAt: -1 },
});

function buildCrudControllers(
  service: ReturnType<typeof createCrudRepository>,
  { autoSlugField, onMutate }: { autoSlugField?: string; onMutate?: () => void } = {}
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
      onMutate?.();
      res.status(201).json({ data, error: null });
    }),
    update: asyncHandler(async (req, res) => {
      const data = await service.update(req.validated?.params.id, req.validated?.body);
      onMutate?.();
      res.status(200).json({ data, error: null });
    }),
    remove: asyncHandler(async (req, res) => {
      const data = await service.remove(req.validated?.params.id);
      onMutate?.();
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
export const creative = buildCrudControllers(creativeService, {
  autoSlugField: 'title',
  onMutate: invalidateCreativeCache,
});
function normalizeKnowledgePayload(raw: Record<string, unknown>, isCreate: boolean) {
  const body = { ...raw };
  const titleEn = typeof body.titleEn === 'string' ? body.titleEn.trim() : '';
  const titleId = typeof body.titleId === 'string' ? body.titleId.trim() : '';
  const legacyTitle = typeof body.title === 'string' ? body.title.trim() : '';
  const contentEn = typeof body.contentEn === 'string' ? body.contentEn.trim() : '';
  const contentId = typeof body.contentId === 'string' ? body.contentId.trim() : '';
  const legacyContent = typeof body.content === 'string' ? body.content.trim() : '';

  if (titleEn || titleId || legacyTitle) {
    body.title = titleEn || legacyTitle || titleId;
    if (!titleEn && legacyTitle) body.titleEn = legacyTitle;
  }
  if (contentEn || contentId || legacyContent) {
    body.content = contentEn || legacyContent || contentId;
    if (!contentEn && legacyContent) body.contentEn = legacyContent;
  }
  if (typeof body.slug === 'string') {
    const cleanSlug = body.slug.trim();
    if (!cleanSlug) {
      const baseTitle = String(body.titleEn || body.titleId || body.title || '');
      if (baseTitle) body.slug = slugify(baseTitle);
      else delete body.slug;
    } else {
      body.slug = cleanSlug;
    }
  } else if (isCreate) {
    const baseTitle = String(body.titleEn || body.titleId || body.title || '');
    if (baseTitle) body.slug = slugify(baseTitle);
  }
  if (isCreate) {
    body.source = 'admin';
  }
  return body;
}

const baseKnowledge = buildCrudControllers(knowledgeService);
export const knowledge = {
  list: baseKnowledge.list,
  create: asyncHandler(async (req, res) => {
    const body = normalizeKnowledgePayload(req.validated?.body || {}, true);
    const data = await knowledgeService.create(body);
    res.status(201).json({ data, error: null });
  }),
  update: asyncHandler(async (req, res) => {
    const body = normalizeKnowledgePayload(req.validated?.body || {}, false);
    const data = await knowledgeService.update(req.validated?.params.id, body);
    res.status(200).json({ data, error: null });
  }),
  remove: baseKnowledge.remove,
};

export const profile = {
  get: asyncHandler(async (_req, res) => {
    const data = await getPublicProfile();
    res.status(200).json({ data, error: null });
  }),
  put: asyncHandler(async (req, res) => {
    const data = await upsertProfile(req.validated.body);
    res.status(200).json({ data, error: null });
  }),
  setLanguage: asyncHandler(async (req, res) => {
    const data = await updateProfileLanguage(req.validated.body.idEnabled);
    res.status(200).json({ data, error: null });
  }),
  uploadCv: asyncHandler(async (req, res) => {
    const data = await uploadProfileCv(req.file);
    res.status(200).json({ data, error: null });
  }),
  removeCv: asyncHandler(async (_req, res) => {
    const data = await removeProfileCv();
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

export const chatSessions = {
  list: asyncHandler(async (req, res) => {
    const result = await listChatSessions(req.query);
    res.status(200).json({ ...result, error: null });
  }),
  detail: asyncHandler(async (req, res) => {
    const data = await getChatSessionDetail(String(req.params.sessionId || ''));
    res.status(200).json({ data, error: null });
  }),
  remove: asyncHandler(async (req, res) => {
    const data = await deleteChatSession(String(req.params.sessionId || ''));
    res.status(200).json({ data, error: null });
  }),
  bulkRemove: asyncHandler(async (_req, res) => {
    const data = await deleteAllChatSessions();
    res.status(200).json({ data, error: null });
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

export const assets3D = {
  list: asyncHandler(async (_req, res) => {
    const data = await listAdminAssets3D();
    res.status(200).json({ data, error: null });
  }),
  create: asyncHandler(async (req, res) => {
    const data = await createAsset3D(req.validated.body);
    res.status(201).json({ data, error: null });
  }),
  update: asyncHandler(async (req, res) => {
    const data = await updateAsset3D(req.validated.params.id, req.validated.body);
    res.status(200).json({ data, error: null });
  }),
  reorder: asyncHandler(async (req, res) => {
    const data = await reorderAssets3D(req.validated.body.ids);
    res.status(200).json({ data, error: null });
  }),
  uploadGlb: asyncHandler(async (req, res) => {
    const data = await uploadAsset3DGlb(req.validated.params.id, req.file);
    res.status(200).json({ data, error: null });
  }),
  uploadPoster: asyncHandler(async (req, res) => {
    const data = await uploadAsset3DPoster(req.validated.params.id, req.file);
    res.status(200).json({ data, error: null });
  }),
  remove: asyncHandler(async (req, res) => {
    const data = await deleteAsset3D(req.validated.params.id);
    res.status(200).json({ data, error: null });
  }),
};

export const tracks = {
  list: asyncHandler(async (_req, res) => {
    const data = await listAdminTracks();
    res.status(200).json({ data, error: null });
  }),
  create: asyncHandler(async (req, res) => {
    const data = await createTrack(req.validated.body);
    res.status(201).json({ data, error: null });
  }),
  update: asyncHandler(async (req, res) => {
    const data = await updateTrack(req.validated.params.id, req.validated.body);
    res.status(200).json({ data, error: null });
  }),
  reorder: asyncHandler(async (req, res) => {
    const data = await reorderTracks(req.validated.body.ids);
    res.status(200).json({ data, error: null });
  }),
  uploadAudio: asyncHandler(async (req, res) => {
    const data = await uploadTrackAudio(req.validated.params.id, req.file);
    res.status(200).json({ data, error: null });
  }),
  uploadThumbnail: asyncHandler(async (req, res) => {
    const data = await uploadTrackCover(req.validated.params.id, req.file);
    res.status(200).json({ data, error: null });
  }),
  remove: asyncHandler(async (req, res) => {
    const data = await deleteTrack(req.validated.params.id);
    res.status(200).json({ data, error: null });
  }),
};

export const works = {
  list: asyncHandler(async (req, res) => {
    const data = await listAdminWorks(req.query);
    res.status(200).json({ data, error: null });
  }),
  create: asyncHandler(async (req, res) => {
    const data = await createWork(req.validated.body);
    res.status(201).json({ data, error: null });
  }),
  update: asyncHandler(async (req, res) => {
    const data = await updateWork(req.validated.params.id, req.validated.body);
    res.status(200).json({ data, error: null });
  }),
  remove: asyncHandler(async (req, res) => {
    const data = await deleteWork(req.validated.params.id);
    res.status(200).json({ data, error: null });
  }),
  reorder: asyncHandler(async (req, res) => {
    const data = await reorderWorks(req.validated.body);
    res.status(200).json({ data, error: null });
  }),
  publish: asyncHandler(async (req, res) => {
    const data = await togglePublishWork(req.validated.params.id, req.validated.body.published);
    res.status(200).json({ data, error: null });
  }),
  upload: asyncHandler(async (req, res) => {
    const data = await uploadWorkImageFile(req.file, req.body?.alt || '');
    res.status(201).json({ data, error: null });
  }),
};
