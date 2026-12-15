import crypto from 'node:crypto';
import sharp from 'sharp';
import { getSupabaseClient } from '../config/supabase.js';
import { getStorageAdapter } from './storage/index.js';
import { AppError } from '../utils/AppError.js';
import { slugify } from '../utils/slugify.js';
import { isValidGlbMagicBytes, sanitizeGlbFilename } from '../middleware/upload.js';
import { throwIfDbError } from '../repositories/dbErrors.js';
import { mapAsset3D, payloadToSnake } from '../repositories/mappers.js';

export async function listPublicAssets3D() {
  const supabase = getSupabaseClient();
  const { data: rows, error } = await supabase
    .from('assets_3d')
    .select('*')
    .eq('published', true)
    .order('order', { ascending: true })
    .order('created_at', { ascending: false });
  throwIfDbError(error);
  return (rows || []).map(mapAsset3D);
}

export async function listAdminAssets3D() {
  const supabase = getSupabaseClient();
  const { data: rows, error } = await supabase
    .from('assets_3d')
    .select('*')
    .order('order', { ascending: true })
    .order('created_at', { ascending: false });
  throwIfDbError(error);
  return (rows || []).map(mapAsset3D);
}

async function resolveUniqueSlug(baseInput: string, excludeId?: string) {
  const supabase = getSupabaseClient();
  const base = slugify(baseInput) || `asset-${Date.now()}`;
  let candidate = base;
  let suffix = 2;
  while (true) {
    let req = supabase.from('assets_3d').select('id').eq('slug', candidate);
    if (excludeId) req = req.neq('id', excludeId);
    const { data: existing, error } = await req.maybeSingle();
    throwIfDbError(error);
    if (!existing) return candidate;
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
}

export async function createAsset3D(payload: {
  title: string;
  slug?: string;
  description?: string;
  category?: string;
  tags?: string[];
  order?: number;
  published?: boolean;
}) {
  const supabase = getSupabaseClient();
  const slug = await resolveUniqueSlug(payload.slug || payload.title);
  let order = payload.order;
  if (order === undefined || order === 0) {
    const { data: last } = await supabase
      .from('assets_3d')
      .select('order')
      .order('order', { ascending: false })
      .limit(1)
      .maybeSingle();
    order = last ? (last.order ?? 0) + 1 : 0;
  }

  const { data: doc, error } = await supabase
    .from('assets_3d')
    .insert({
      title: payload.title,
      slug,
      description: payload.description ?? '',
      category: payload.category ?? 'Props',
      tags: payload.tags ?? [],
      order,
      published: payload.published ?? true,
    })
    .select('*')
    .single();
  throwIfDbError(error);

  return mapAsset3D(doc);
}

export async function updateAsset3D(
  id: string,
  payload: {
    title?: string;
    slug?: string;
    description?: string;
    category?: string;
    tags?: string[];
    order?: number;
    published?: boolean;
  }
) {
  const updateData: Record<string, unknown> = { ...payload };
  if (payload.slug) {
    updateData.slug = await resolveUniqueSlug(payload.slug, id);
  }
  const supabase = getSupabaseClient();
  const snake = payloadToSnake(updateData);
  const { data: doc, error } = await supabase
    .from('assets_3d')
    .update(snake)
    .eq('id', id)
    .select('*')
    .maybeSingle();
  throwIfDbError(error);

  if (!doc) {
    throw new AppError('Asset3D not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return mapAsset3D(doc);
}

export async function reorderAssets3D(ids: string[]) {
  if (ids.length === 0) return [];
  const supabase = getSupabaseClient();
  await Promise.all(
    ids.map(async (id, index) => {
      const { error } = await supabase.from('assets_3d').update({ order: index }).eq('id', id);
      throwIfDbError(error);
    })
  );
  return listAdminAssets3D();
}

export async function uploadAsset3DGlb(id: string, file?: Express.Multer.File) {
  const supabase = getSupabaseClient();
  const { data: asset, error: findErr } = await supabase
    .from('assets_3d')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  throwIfDbError(findErr);

  if (!asset) {
    throw new AppError('Asset3D not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  if (!file?.buffer) {
    throw new AppError('GLB file is required', { statusCode: 400, code: 'INVALID_UPLOAD' });
  }
  if (!isValidGlbMagicBytes(file.buffer)) {
    throw new AppError('Invalid GLB file: missing binary glTF magic header.', {
      statusCode: 400,
      code: 'INVALID_GLB_MAGIC',
    });
  }

  const now = new Date();
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const safeName = sanitizeGlbFilename(file.originalname);
  const key = `3d/${year}/${month}/${crypto.randomUUID()}-${safeName}`;

  const storage = getStorageAdapter();
  const stored = await storage.put({
    buffer: file.buffer,
    key,
    mimeType: 'model/gltf-binary',
  });

  if (asset.glb_storage_key) {
    await storage.remove(asset.glb_storage_key);
  }

  const { data: updated, error: updErr } = await supabase
    .from('assets_3d')
    .update({
      glb_url: stored.url,
      glb_storage_key: stored.storageKey,
      glb_size: file.buffer.length,
    })
    .eq('id', id)
    .select('*')
    .single();
  throwIfDbError(updErr);

  return mapAsset3D(updated);
}

export async function uploadAsset3DPoster(id: string, file?: Express.Multer.File) {
  const supabase = getSupabaseClient();
  const { data: asset, error: findErr } = await supabase
    .from('assets_3d')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  throwIfDbError(findErr);

  if (!asset) {
    throw new AppError('Asset3D not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  if (!file?.buffer) {
    throw new AppError('Poster image file is required', {
      statusCode: 400,
      code: 'INVALID_UPLOAD',
    });
  }

  let processedBuffer: Buffer;
  try {
    processedBuffer = await sharp(file.buffer)
      .rotate()
      .resize({ width: 1200, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw new AppError('Invalid or corrupted poster image file', {
      statusCode: 400,
      code: 'INVALID_UPLOAD',
    });
  }

  const now = new Date();
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const key = `3d/${year}/${month}/${crypto.randomUUID()}-poster.webp`;

  const storage = getStorageAdapter();
  const stored = await storage.put({
    buffer: processedBuffer,
    key,
    mimeType: 'image/webp',
  });

  if (asset.poster_storage_key) {
    await storage.remove(asset.poster_storage_key);
  }

  const { data: updated, error: updErr } = await supabase
    .from('assets_3d')
    .update({
      poster_url: stored.url,
      poster_storage_key: stored.storageKey,
    })
    .eq('id', id)
    .select('*')
    .single();
  throwIfDbError(updErr);

  return mapAsset3D(updated);
}

export async function deleteAsset3D(id: string) {
  const supabase = getSupabaseClient();
  const { data: asset, error: findErr } = await supabase
    .from('assets_3d')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  throwIfDbError(findErr);

  if (!asset) {
    throw new AppError('Asset3D not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  const storage = getStorageAdapter();
  await Promise.all([
    asset.glb_storage_key ? storage.remove(asset.glb_storage_key) : Promise.resolve(),
    asset.poster_storage_key ? storage.remove(asset.poster_storage_key) : Promise.resolve(),
  ]);

  const { error: delErr } = await supabase.from('assets_3d').delete().eq('id', id);
  throwIfDbError(delErr);

  return { deleted: true };
}
