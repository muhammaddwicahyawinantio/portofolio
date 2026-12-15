import crypto from 'node:crypto';
import sharp from 'sharp';
import { getSupabaseClient } from '../config/supabase.js';
import { getStorageAdapter } from './storage/index.js';
import { AppError } from '../utils/AppError.js';
import { slugify } from '../utils/slugify.js';
import { isValidThumbnailMagicBytes } from '../middleware/upload.js';
import { throwIfDbError } from '../repositories/dbErrors.js';
import { matchesSearchFields } from '../repositories/crud.repo.js';
import { mapProject, mapWork, payloadToSnake } from '../repositories/mappers.js';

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
  const cover = project.cover;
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
  const supabase = getSupabaseClient();
  const isFeatured = query.featured === 'true' || query.featured === true;

  let limit = 0;
  if (query.limit !== undefined) {
    const parsed = Number(query.limit);
    if (Number.isFinite(parsed) && parsed > 0) {
      limit = Math.min(Math.floor(parsed), 50);
    }
  } else if (isFeatured) {
    limit = 5;
  }

  let req = supabase
    .from('projects')
    .select('*, cover:media!projects_cover_media_id_fkey(id, url, alt)')
    .eq('status', 'published')
    .order('order', { ascending: true })
    .order('year', { ascending: false });

  if (isFeatured) {
    req = req.eq('featured', true);
  }
  if (limit > 0) {
    req = req.limit(limit);
  }

  const { data: docs, error } = await req;
  throwIfDbError(error);

  return (docs || []).map((row) => mapProjectToWorkItem(mapProject(row)));
}

export async function getPublicWorkBySlug(slug: string) {
  const supabase = getSupabaseClient();
  const { data: project, error } = await supabase
    .from('projects')
    .select('*, cover:media!projects_cover_media_id_fkey(id, url, alt)')
    .eq('slug', slug.toLowerCase())
    .eq('status', 'published')
    .maybeSingle();
  throwIfDbError(error);

  if (!project) {
    throw new AppError('Work not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return mapProjectToWorkItem(mapProject(project));
}

export async function listAdminWorks(query: { q?: unknown; category?: unknown } = {}) {
  const supabase = getSupabaseClient();
  const { data: rows, error } = await supabase
    .from('works')
    .select('*')
    .order('order', { ascending: true })
    .order('created_at', { ascending: false });
  throwIfDbError(error);

  let items = (rows || []).map((r) => mapWork(r)!);
  if (typeof query.category === 'string' && query.category.trim() && query.category !== 'all') {
    const cat = query.category.trim();
    items = items.filter((w) => w.category === cat);
  }
  if (typeof query.q === 'string' && query.q.trim()) {
    const q = query.q.trim();
    items = items.filter((w) => matchesSearchFields(w, q, ['title', 'category', 'shortDescription']));
  }
  return items;
}

export async function createWork(payload: Record<string, any>) {
  const slug = payload.slug ? slugify(payload.slug) : slugify(payload.title);
  if (!slug) {
    throw new AppError('Valid slug could not be generated from title', {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
    });
  }

  const supabase = getSupabaseClient();
  const { data: existing, error: existErr } = await supabase
    .from('works')
    .select('id')
    .eq('slug', slug)
    .maybeSingle();
  throwIfDbError(existErr);
  if (existing) {
    throw new AppError(`Slug "${slug}" already exists`, { statusCode: 409, code: 'CONFLICT' });
  }

  let order = payload.order;
  if (order === undefined || order === null) {
    const { data: last } = await supabase
      .from('works')
      .select('order')
      .order('order', { ascending: false })
      .limit(1)
      .maybeSingle();
    order = last && typeof last.order === 'number' ? last.order + 1 : 0;
  }

  const snake = payloadToSnake({ ...payload, slug, order });
  const { data: created, error } = await supabase.from('works').insert(snake).select('*').single();
  throwIfDbError(error);

  return mapWork(created);
}

export async function updateWork(id: string, payload: Record<string, any>) {
  const supabase = getSupabaseClient();
  const { data: current, error: curErr } = await supabase
    .from('works')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  throwIfDbError(curErr);

  if (!current) {
    throw new AppError('Work not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  const nextData: Record<string, any> = { ...payload };
  if (payload.slug !== undefined) {
    const normalizedSlug = payload.slug
      ? slugify(payload.slug)
      : slugify(payload.title || current.title);
    const { data: conflict } = await supabase
      .from('works')
      .select('id')
      .eq('slug', normalizedSlug)
      .neq('id', id)
      .maybeSingle();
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

  const snake = payloadToSnake(nextData);
  const { data: updated, error } = await supabase
    .from('works')
    .update(snake)
    .eq('id', id)
    .select('*')
    .single();
  throwIfDbError(error);

  if (newImageUrl && oldImageUrl && newImageUrl !== oldImageUrl) {
    await removeOldWorkImage(oldImageUrl, oldPublicId);
  }

  return mapWork(updated);
}

export async function deleteWork(id: string) {
  const supabase = getSupabaseClient();
  const { data: deleted, error } = await supabase
    .from('works')
    .delete()
    .eq('id', id)
    .select('*')
    .maybeSingle();
  throwIfDbError(error);

  if (!deleted) {
    throw new AppError('Work not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  await removeOldWorkImage(deleted.image?.url, deleted.image?.publicId);
  return { deleted: true };
}

export async function reorderWorks(items: Array<{ id: string; order: number }>) {
  const supabase = getSupabaseClient();
  await Promise.all(
    items.map(async (item) => {
      const { error } = await supabase.from('works').update({ order: item.order }).eq('id', item.id);
      throwIfDbError(error);
    })
  );
  const { data: rows, error } = await supabase
    .from('works')
    .select('*')
    .order('order', { ascending: true })
    .order('created_at', { ascending: false });
  throwIfDbError(error);
  return (rows || []).map(mapWork);
}

export async function togglePublishWork(id: string, published: boolean) {
  const supabase = getSupabaseClient();
  const { data: updated, error } = await supabase
    .from('works')
    .update({ published })
    .eq('id', id)
    .select('*')
    .maybeSingle();
  throwIfDbError(error);

  if (!updated) {
    throw new AppError('Work not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return mapWork(updated);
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
