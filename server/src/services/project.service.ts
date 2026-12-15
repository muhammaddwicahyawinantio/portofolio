import { CreativeItem, Media, Profile, Project } from '../models/index.js';
import { getStorageAdapter } from './storage/index.js';
import { AppError } from '../utils/AppError.js';
import { slugify } from '../utils/slugify.js';
import { parsePagination, buildPaginationMeta, parseSort } from '../utils/pagination.js';

function escapeRegex(value: unknown): string {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function serializeProject(doc: any) {
  if (!doc) return null;
  const { coverMediaId, galleryMediaIds, ...rest } = doc;
  const cover =
    coverMediaId && typeof coverMediaId === 'object' && coverMediaId.url
      ? { _id: coverMediaId._id, url: coverMediaId.url, alt: coverMediaId.alt || '' }
      : null;
  const gallery = Array.isArray(galleryMediaIds)
    ? galleryMediaIds
        .filter((m) => m && typeof m === 'object' && m.url)
        .map((m) => ({ _id: m._id, url: m.url, alt: m.alt || '' }))
    : [];

  return {
    ...rest,
    coverMediaId: cover ? cover._id : coverMediaId || null,
    cover,
    galleryMediaIds: gallery.length > 0 ? gallery.map((g) => g._id) : galleryMediaIds || [],
    gallery,
  };
}

interface ProjectListQuery {
  page?: string | number;
  limit?: string | number;
  category?: string;
  featured?: string;
  status?: string;
  q?: string;
  sort?: string;
}

export async function listPublicProjects(query: ProjectListQuery = {}) {
  const { page, limit, skip } = parsePagination({ ...query, limit: query.limit || 20 });
  const filter: Record<string, unknown> = { status: 'published' };

  if (typeof query.category === 'string' && query.category && query.category !== 'all') {
    filter.category = query.category;
  }
  if (query.featured === 'true') {
    filter.featured = true;
  }
  if (typeof query.q === 'string' && query.q.trim()) {
    const regex = new RegExp(escapeRegex(query.q.trim()), 'i');
    filter.$or = [{ title: regex }, { summary: regex }, { tags: regex }, { stack: regex }];
  }

  const sort = parseSort(query.sort, { featured: -1, order: 1, year: -1 });
  const [items, total] = await Promise.all([
    Project.find(filter)
      .populate('coverMediaId', 'url alt')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Project.countDocuments(filter),
  ]);

  return {
    data: items.map(serializeProject),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getPublicProjectBySlug(slug: string) {
  const project = await Project.findOne({ slug: slug.toLowerCase(), status: 'published' })
    .populate('coverMediaId', 'url alt')
    .populate('galleryMediaIds', 'url alt')
    .lean();

  if (!project) {
    throw new AppError('Project not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  const ordered = await Project.find({ status: 'published' })
    .select('title slug year order')
    .sort({ order: 1, year: -1 })
    .lean();

  const currentIdx = ordered.findIndex((p) => p.slug === project.slug);
  const nextDoc =
    ordered.length > 1 ? ordered[(currentIdx + 1) % ordered.length] : null;

  return {
    project: serializeProject(project),
    nextProject: nextDoc
      ? { title: nextDoc.title, slug: nextDoc.slug, year: nextDoc.year }
      : null,
  };
}

export async function listAdminProjects(query: ProjectListQuery = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter: Record<string, unknown> = {};

  if (typeof query.status === 'string' && query.status && query.status !== 'all') {
    filter.status = query.status;
  }
  if (typeof query.category === 'string' && query.category && query.category !== 'all') {
    filter.category = query.category;
  }
  if (typeof query.q === 'string' && query.q.trim()) {
    const regex = new RegExp(escapeRegex(query.q.trim()), 'i');
    filter.$or = [{ title: regex }, { slug: regex }, { tags: regex }, { stack: regex }];
  }

  const sort = parseSort(query.sort, { order: 1, updatedAt: -1 });
  const [items, total] = await Promise.all([
    Project.find(filter)
      .populate('coverMediaId', 'url alt')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Project.countDocuments(filter),
  ]);

  return {
    data: items.map(serializeProject),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getProjectById(id: string) {
  const doc = await Project.findById(id)
    .populate('coverMediaId', 'url alt')
    .populate('galleryMediaIds', 'url alt')
    .lean();

  if (!doc) {
    throw new AppError('Project not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return serializeProject(doc);
}

export async function createProject(payload: Record<string, unknown>) {
  const slug = (payload.slug as string) || slugify(payload.title);
  const doc = await Project.create({ ...payload, slug });
  return getProjectById(String(doc._id));
}

export async function updateProject(id: string, payload: Record<string, unknown>) {
  const update = { ...payload };
  if (update.title && !update.slug) {
    // Preserve existing slug unless explicitly changed.
  } else if (update.slug) {
    update.slug = slugify(update.slug);
  }

  const doc = await Project.findByIdAndUpdate(id, update, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!doc) {
    throw new AppError('Project not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return getProjectById(doc._id);
}

export async function deleteProject(id: string) {
  const doc = await Project.findByIdAndDelete(id);
  if (!doc) {
    throw new AppError('Project not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  // Clean up orphaned media files referenced only by this deleted project
  const mediaIds = [
    ...(doc.coverMediaId ? [doc.coverMediaId] : []),
    ...(Array.isArray(doc.galleryMediaIds) ? doc.galleryMediaIds : []),
  ];

  for (const mediaId of mediaIds) {
    const [usedInProjects, usedInProfile, usedInCreative] = await Promise.all([
      Project.exists({ $or: [{ coverMediaId: mediaId }, { galleryMediaIds: mediaId }] }),
      Profile.exists({ $or: [{ avatarMediaId: mediaId }, { heroImageMediaId: mediaId }] }),
      CreativeItem.exists({ coverMediaId: mediaId }),
    ]);

    if (!usedInProjects && !usedInProfile && !usedInCreative) {
      const media = await Media.findByIdAndDelete(mediaId);
      if (media?.storageKey) {
        await getStorageAdapter().remove(media.storageKey).catch(() => undefined);
      }
    }
  }

  return { deleted: true };
}
