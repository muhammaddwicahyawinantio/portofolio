import crypto from 'node:crypto';
import sharp from 'sharp';
import { Project, Work } from '../models/index.js';
import { getStorageAdapter } from './storage/index.js';
import { AppError } from '../utils/AppError.js';
import { slugify } from '../utils/slugify.js';
import { isValidThumbnailMagicBytes } from '../middleware/upload.js';

function extractLocalStorageKey(url?: string, publicId?: string): string | null {
  if (publicId && publicId.startsWith('works/')) {
    return publicId;
  }
  if (url && url.startsWith('/uploads/works/')) {
    return url.slice('/uploads/'.length);
  }
  return null;
}

async function removeOldWorkImage(url?: string, publicId?: string) {
  const key = extractLocalStorageKey(url, publicId);
  if (!key) return;
  await getStorageAdapter().remove(key).catch(() => {});
}

function mapProjectToWorkItem(project: any) {
  const cover =
    project.coverMediaId && typeof project.coverMediaId === 'object' && project.coverMediaId.url
      ? project.coverMediaId
      : null;

  return {
    _id: String(project._id),
    title: project.title,
    slug: project.slug,
    category: project.category,
    year: String(project.year),
    shortDescription: project.summary || '',
    description: project.content || project.summary || '',
    image: {
      url: cover?.url || '',
      publicId: cover?._id ? String(cover._id) : '',
      width: 1480,
      height: 1000,
      alt: cover?.alt || `${project.title} preview`,
    },
    tone: '#cfcfcf',
    stack: Array.isArray(project.stack) ? project.stack : [],
    liveUrl: project.links?.live || '',
    repoUrl: project.links?.repo || '',
    featured: Boolean(project.featured),
    published: project.status === 'published',
    order: typeof project.order === 'number' ? project.order : 0,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

export async function listPublicWorks(query: { featured?: unknown; limit?: unknown } = {}) {
  const filter: Record<string, unknown> = { status: 'published' };
  if (query.featured === 'true' || query.featured === true) {
    filter.featured = true;
  }

  let limit = 0;
  if (query.limit !== undefined) {
    const parsed = Number(query.limit);
    if (Number.isFinite(parsed) && parsed > 0) {
      limit = Math.min(Math.floor(parsed), 50);
    }
  } else if (filter.featured) {
    limit = 5;
  }

  const cursor = Project.find(filter)
    .populate('coverMediaId', 'url alt')
    .sort({ order: 1, year: -1 });
  if (limit > 0) {
    cursor.limit(limit);
  }

  const docs = await cursor.lean();
  return docs.map(mapProjectToWorkItem);
}

export async function getPublicWorkBySlug(slug: string) {
  const project = await Project.findOne({ slug: slug.toLowerCase(), status: 'published' })
    .populate('coverMediaId', 'url alt')
    .lean();
  if (!project) {
    throw new AppError('Work not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return mapProjectToWorkItem(project);
}

export async function listAdminWorks(query: { q?: unknown; category?: unknown } = {}) {
  const filter: Record<string, unknown> = {};
  if (typeof query.category === 'string' && query.category.trim() && query.category !== 'all') {
    filter.category = query.category.trim();
  }
  if (typeof query.q === 'string' && query.q.trim()) {
    const regex = new RegExp(query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { category: regex }, { shortDescription: regex }];
  }

  return Work.find(filter).sort({ order: 1, createdAt: -1 }).lean();
}

export async function createWork(payload: Record<string, any>) {
  const slug = payload.slug ? slugify(payload.slug) : slugify(payload.title);
  if (!slug) {
    throw new AppError('Valid slug could not be generated from title', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
    });
  }

  const existing = await Work.findOne({ slug }).lean();
  if (existing) {
    throw new AppError(`Slug "${slug}" already exists`, { statusCode: 409, code: 'CONFLICT' });
  }

  let order = payload.order;
  if (order === undefined || order === null) {
    const last = await Work.findOne().sort({ order: -1 }).select('order').lean();
    order = last && typeof last.order === 'number' ? last.order + 1 : 0;
  }

  const created = await Work.create({
    ...payload,
    slug,
    order,
  });

  return created.toObject();
}

export async function updateWork(id: string, payload: Record<string, any>) {
  const current = await Work.findById(id);
  if (!current) {
    throw new AppError('Work not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  const nextData: Record<string, any> = { ...payload };
  if (payload.slug !== undefined) {
    const normalizedSlug = payload.slug ? slugify(payload.slug) : slugify(payload.title || current.title);
    const conflict = await Work.findOne({ slug: normalizedSlug, _id: { $ne: id } }).lean();
    if (conflict) {
      throw new AppError(`Slug "${normalizedSlug}" already exists`, {
        statusCode: 409,
        code: 'CONFLICT',
      });
    }
    nextData.slug = normalizedSlug;
  }

  const oldImageUrl = current.image?.url;
  const oldPublicId = current.image?.publicId;
  const newImageUrl = payload.image?.url;

  Object.assign(current, nextData);
  await current.save();

  if (newImageUrl && oldImageUrl && newImageUrl !== oldImageUrl) {
    await removeOldWorkImage(oldImageUrl, oldPublicId);
  }

  return current.toObject();
}

export async function deleteWork(id: string) {
  const deleted = await Work.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw new AppError('Work not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  await removeOldWorkImage(deleted.image?.url, deleted.image?.publicId);
  return { deleted: true };
}

export async function reorderWorks(items: Array<{ id: string; order: number }>) {
  const ops = items.map((item) => ({
    updateOne: {
      filter: { _id: item.id },
      update: { $set: { order: item.order } },
    },
  }));

  await Work.bulkWrite(ops);
  return Work.find().sort({ order: 1, createdAt: -1 }).lean();
}

export async function togglePublishWork(id: string, published: boolean) {
  const updated = await Work.findByIdAndUpdate(id, { $set: { published } }, { new: true }).lean();
  if (!updated) {
    throw new AppError('Work not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return updated;
}

export async function uploadWorkImageFile(file?: Express.Multer.File, alt = '') {
  if (!file) {
    throw new AppError('Image file is required', { statusCode: 400, code: 'INVALID_UPLOAD' });
  }

  if (!isValidThumbnailMagicBytes(file.buffer)) {
    throw new AppError('File signature does not match JPG, PNG, or WebP', {
      statusCode: 400,
      code: 'INVALID_UPLOAD',
    });
  }

  const { data: webpBuffer, info } = await sharp(file.buffer)
    .rotate()
    .resize({ width: 2400, withoutEnlargement: true })
    .webp({ quality: 86 })
    .toBuffer({ resolveWithObject: true });

  const key = `works/${crypto.randomUUID()}.webp`;
  const stored = await getStorageAdapter().put({
    buffer: webpBuffer,
    key,
    mimeType: 'image/webp',
  });

  return {
    url: stored.url,
    publicId: stored.storageKey,
    width: info.width || 1920,
    height: info.height || 1200,
    alt,
  };
}
