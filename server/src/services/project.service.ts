import { getSupabaseClient } from '../config/supabase.js';
import { getStorageAdapter } from './storage/index.js';
import { AppError } from '../utils/AppError.js';
import { slugify } from '../utils/slugify.js';
import { parsePagination, buildPaginationMeta, parseSort } from '../utils/pagination.js';
import { throwIfDbError } from '../repositories/dbErrors.js';
import { matchesSearchFields } from '../repositories/crud.repo.js';
import { mapProject, payloadToSnake, toSnakeColumn } from '../repositories/mappers.js';

const PROJECT_SELECT = '*, cover:media!projects_cover_media_id_fkey(id, url, alt)';

interface ProjectListQuery {
  page?: string | number;
  limit?: string | number;
  category?: string;
  featured?: string;
  status?: string;
  q?: string;
  sort?: string;
}

async function fetchGalleryMediaMap(mediaIds: string[]): Promise<Map<string, any>> {
  const unique = [...new Set(mediaIds.filter(Boolean))];
  if (unique.length === 0) return new Map();

  const supabase = getSupabaseClient();
  const { data: rows, error } = await supabase.from('media').select('id, url, alt').in('id', unique);
  throwIfDbError(error);

  return new Map((rows || []).map((r) => [r.id, r]));
}

export async function listPublicProjects(query: ProjectListQuery = {}) {
  const supabase = getSupabaseClient();
  const { page, limit, skip } = parsePagination({ ...query, limit: query.limit || 20 });

  let req = supabase.from('projects').select(PROJECT_SELECT, { count: 'exact' }).eq('status', 'published');

  if (typeof query.category === 'string' && query.category && query.category !== 'all') {
    req = req.eq('category', query.category);
  }
  if (query.featured === 'true') {
    req = req.eq('featured', true);
  }

  const sort = parseSort(query.sort, { featured: -1, order: 1, year: -1 });
  for (const [field, dir] of Object.entries(sort)) {
    req = req.order(toSnakeColumn(field), { ascending: dir === 1 });
  }

  const searchTerm = typeof query.q === 'string' ? query.q.trim() : '';
  if (searchTerm) {
    const { data: rows, error } = await req;
    throwIfDbError(error);
    const mapped = (rows || []).map((r) => mapProject(r)!);
    const filtered = mapped.filter((p) =>
      matchesSearchFields(p, searchTerm, ['title', 'summary', 'tags', 'stack'])
    );
    const paged = filtered.slice(skip, skip + limit);
    return { data: paged, meta: buildPaginationMeta({ page, limit, total: filtered.length }) };
  }

  const { data: rows, error, count } = await req.range(skip, skip + limit - 1);
  throwIfDbError(error);

  return {
    data: (rows || []).map((r) => mapProject(r)),
    meta: buildPaginationMeta({ page, limit, total: count ?? 0 }),
  };
}

export async function getPublicProjectBySlug(slug: string) {
  const supabase = getSupabaseClient();
  const { data: project, error } = await supabase
    .from('projects')
    .select(PROJECT_SELECT)
    .eq('slug', slug.toLowerCase())
    .eq('status', 'published')
    .maybeSingle();
  throwIfDbError(error);

  if (!project) {
    throw new AppError('Project not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  const galleryIds = Array.isArray(project.gallery_media_ids) ? project.gallery_media_ids : [];
  const [galleryMap, orderedRes] = await Promise.all([
    fetchGalleryMediaMap(galleryIds),
    supabase
      .from('projects')
      .select('title, slug, year, order')
      .eq('status', 'published')
      .order('order', { ascending: true })
      .order('year', { ascending: false }),
  ]);
  throwIfDbError(orderedRes.error);

  const galleryRows = galleryIds.map((id: string) => galleryMap.get(id)).filter(Boolean);
  const ordered = orderedRes.data || [];
  const currentIdx = ordered.findIndex((p) => p.slug === project.slug);
  const nextDoc = ordered.length > 1 ? ordered[(currentIdx + 1) % ordered.length] : null;

  return {
    project: mapProject(project, galleryRows),
    nextProject: nextDoc
      ? { title: nextDoc.title, slug: nextDoc.slug, year: nextDoc.year }
      : null,
  };
}

export async function listAdminProjects(query: ProjectListQuery = {}) {
  const supabase = getSupabaseClient();
  const { page, limit, skip } = parsePagination(query);

  let req = supabase.from('projects').select(PROJECT_SELECT, { count: 'exact' });

  if (typeof query.status === 'string' && query.status && query.status !== 'all') {
    req = req.eq('status', query.status);
  }
  if (typeof query.category === 'string' && query.category && query.category !== 'all') {
    req = req.eq('category', query.category);
  }

  const sort = parseSort(query.sort, { order: 1, updatedAt: -1 });
  for (const [field, dir] of Object.entries(sort)) {
    req = req.order(toSnakeColumn(field), { ascending: dir === 1 });
  }

  const searchTerm = typeof query.q === 'string' ? query.q.trim() : '';
  if (searchTerm) {
    const { data: rows, error } = await req;
    throwIfDbError(error);
    const mapped = (rows || []).map((r) => mapProject(r)!);
    const filtered = mapped.filter((p) =>
      matchesSearchFields(p, searchTerm, ['title', 'slug', 'tags', 'stack'])
    );
    const paged = filtered.slice(skip, skip + limit);
    return { data: paged, meta: buildPaginationMeta({ page, limit, total: filtered.length }) };
  }

  const { data: rows, error, count } = await req.range(skip, skip + limit - 1);
  throwIfDbError(error);

  return {
    data: (rows || []).map((r) => mapProject(r)),
    meta: buildPaginationMeta({ page, limit, total: count ?? 0 }),
  };
}

export async function getProjectById(id: string) {
  const supabase = getSupabaseClient();
  const { data: doc, error } = await supabase
    .from('projects')
    .select(PROJECT_SELECT)
    .eq('id', id)
    .maybeSingle();
  throwIfDbError(error);

  if (!doc) {
    throw new AppError('Project not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  const galleryIds = Array.isArray(doc.gallery_media_ids) ? doc.gallery_media_ids : [];
  const galleryMap = await fetchGalleryMediaMap(galleryIds);
  const galleryRows = galleryIds.map((gid: string) => galleryMap.get(gid)).filter(Boolean);
  return mapProject(doc, galleryRows);
}

export async function createProject(payload: Record<string, unknown>) {
  const supabase = getSupabaseClient();
  const slug = (payload.slug as string) || slugify(payload.title);
  const snake = payloadToSnake({ ...payload, slug });
  const { data: doc, error } = await supabase.from('projects').insert(snake).select('id').single();
  throwIfDbError(error);
  if (!doc) {
    throw new AppError('Failed to create project', { statusCode: 500, code: 'INTERNAL_ERROR' });
  }

  return getProjectById(doc.id);
}

export async function updateProject(id: string, payload: Record<string, unknown>) {
  const update: Record<string, unknown> = { ...payload };
  if (update.title && !update.slug) {
    // Preserve existing slug unless explicitly changed.
  } else if (update.slug) {
    update.slug = slugify(update.slug);
  }

  const supabase = getSupabaseClient();
  const snake = payloadToSnake(update);
  const { data: doc, error } = await supabase
    .from('projects')
    .update(snake)
    .eq('id', id)
    .select('id')
    .maybeSingle();
  throwIfDbError(error);

  if (!doc) {
    throw new AppError('Project not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return getProjectById(doc.id);
}

export async function deleteProject(id: string) {
  const supabase = getSupabaseClient();
  const { data: doc, error } = await supabase
    .from('projects')
    .delete()
    .eq('id', id)
    .select('id, cover_media_id, gallery_media_ids')
    .maybeSingle();
  throwIfDbError(error);

  if (!doc) {
    throw new AppError('Project not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  const mediaIds: string[] = [
    ...(doc.cover_media_id ? [doc.cover_media_id] : []),
    ...(Array.isArray(doc.gallery_media_ids) ? doc.gallery_media_ids : []),
  ];

  for (const mediaId of mediaIds) {
    const [projCover, projGallery, profRes, creativeRes] = await Promise.all([
      supabase.from('projects').select('id', { count: 'exact', head: true }).eq('cover_media_id', mediaId),
      supabase
        .from('projects')
        .select('id', { count: 'exact', head: true })
        .contains('gallery_media_ids', [mediaId]),
      supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .or(`avatar_media_id.eq.${mediaId},hero_image_media_id.eq.${mediaId}`),
      supabase
        .from('creative_items')
        .select('id', { count: 'exact', head: true })
        .eq('cover_media_id', mediaId),
    ]);

    const inUse =
      (projCover.count ?? 0) > 0 ||
      (projGallery.count ?? 0) > 0 ||
      (profRes.count ?? 0) > 0 ||
      (creativeRes.count ?? 0) > 0;

    if (!inUse) {
      const { data: media } = await supabase
        .from('media')
        .delete()
        .eq('id', mediaId)
        .select('storage_key')
        .maybeSingle();
      if (media?.storage_key) {
        await getStorageAdapter().remove(media.storage_key).catch(() => undefined);
      }
    }
  }

  return { deleted: true };
}
