import crypto from 'node:crypto';
import sharp from 'sharp';
import { getSupabaseClient } from '../config/supabase.js';
import { getStorageAdapter } from './storage/index.js';
import { AppError } from '../utils/AppError.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';
import { throwIfDbError } from '../repositories/dbErrors.js';
import { mapMedia } from '../repositories/mappers.js';

const MAX_IMAGE_WIDTH = 2000;
const WEBP_QUALITY = 82;

export async function uploadImage({
  file,
  alt = '',
  uploadedBy = null,
}: {
  file?: Express.Multer.File;
  alt?: string;
  uploadedBy?: string | null;
}) {
  if (!file?.buffer) {
    throw new AppError('Image file is required', { statusCode: 400, code: 'INVALID_UPLOAD' });
  }

  let processedBuffer;
  let info;
  try {
    const result = await sharp(file.buffer)
      .rotate()
      .resize({ width: MAX_IMAGE_WIDTH, withoutEnlargement: true })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer({ resolveWithObject: true });

    processedBuffer = result.data;
    info = result.info;
  } catch {
    throw new AppError('Invalid or corrupted image file', {
      statusCode: 400,
      code: 'INVALID_UPLOAD',
    });
  }

  const now = new Date();
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const filename = `${crypto.randomUUID()}.webp`;
  const key = `${year}/${month}/${filename}`;

  const storage = getStorageAdapter();
  const stored = await storage.put({ buffer: processedBuffer, key, mimeType: 'image/webp' });

  const supabase = getSupabaseClient();
  const { data: media, error } = await supabase
    .from('media')
    .insert({
      filename,
      original_name: file.originalname || filename,
      mime_type: 'image/webp',
      size_bytes: info.size,
      width: info.width,
      height: info.height,
      url: stored.url,
      storage_key: stored.storageKey,
      provider: storage.provider,
      alt,
      uploaded_by: uploadedBy,
    })
    .select('*')
    .single();
  throwIfDbError(error);

  return mapMedia(media);
}

export async function listMedia(
  query: { page?: string | number; limit?: string | number; q?: string } = {}
) {
  const supabase = getSupabaseClient();
  const { page, limit, skip } = parsePagination(query);

  let req = supabase.from('media').select('*', { count: 'exact' }).order('created_at', { ascending: false });

  if (typeof query.q === 'string' && query.q.trim()) {
    const term = query.q.trim().replace(/[%_,]/g, '');
    if (term) {
      req = req.or(`original_name.ilike.%${term}%,alt.ilike.%${term}%,filename.ilike.%${term}%`);
    }
  }

  const { data: items, error, count } = await req.range(skip, skip + limit - 1);
  throwIfDbError(error);

  return {
    data: (items || []).map(mapMedia),
    meta: buildPaginationMeta({ page, limit, total: count ?? 0 }),
  };
}

export async function updateMedia(id: string, { alt }: { alt: string }) {
  const supabase = getSupabaseClient();
  const { data: updated, error } = await supabase
    .from('media')
    .update({ alt })
    .eq('id', id)
    .select('*')
    .maybeSingle();
  throwIfDbError(error);

  if (!updated) {
    throw new AppError('Media not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return mapMedia(updated);
}

export async function deleteMedia(id: string) {
  const supabase = getSupabaseClient();
  const { data: media, error } = await supabase.from('media').select('*').eq('id', id).maybeSingle();
  throwIfDbError(error);

  if (!media) {
    throw new AppError('Media not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  const storage = getStorageAdapter();
  await storage.remove(media.storage_key);

  // Clean up gallery array references via RPC before deleting media (ON DELETE SET NULL handles scalar FKs)
  const { error: rpcError } = await supabase.rpc('remove_gallery_media_ref', {
    target_media_id: media.id,
  });
  throwIfDbError(rpcError);

  const { error: delError } = await supabase.from('media').delete().eq('id', media.id);
  throwIfDbError(delError);

  return { deleted: true };
}
