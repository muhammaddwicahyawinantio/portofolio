import crypto from 'node:crypto';
import sharp from 'sharp';
import { getSupabaseClient } from '../config/supabase.js';
import { getStorageAdapter } from './storage/index.js';
import { AppError } from '../utils/AppError.js';
import {
  isValidMp3MagicBytes,
  isValidThumbnailMagicBytes,
  sanitizeMp3Filename,
} from '../middleware/upload.js';
import { throwIfDbError } from '../repositories/dbErrors.js';
import { mapTrack, payloadToSnake } from '../repositories/mappers.js';

export async function listPublicTracks() {
  const supabase = getSupabaseClient();
  const { data: rows, error } = await supabase
    .from('tracks')
    .select('*')
    .eq('published', true)
    .order('order', { ascending: true })
    .order('created_at', { ascending: true });
  throwIfDbError(error);
  return (rows || []).map(mapTrack);
}

export async function listAdminTracks() {
  const supabase = getSupabaseClient();
  const { data: rows, error } = await supabase
    .from('tracks')
    .select('*')
    .order('order', { ascending: true })
    .order('created_at', { ascending: true });
  throwIfDbError(error);
  return (rows || []).map(mapTrack);
}

export async function createTrack(payload: {
  title: string;
  artist: string;
  order?: number;
  published?: boolean;
}) {
  const supabase = getSupabaseClient();
  let order = payload.order;
  if (order === undefined || order === 0) {
    const { data: last } = await supabase
      .from('tracks')
      .select('order')
      .order('order', { ascending: false })
      .limit(1)
      .maybeSingle();
    order = last ? (last.order ?? 0) + 1 : 0;
  }

  const { data: doc, error } = await supabase
    .from('tracks')
    .insert({
      title: payload.title,
      artist: payload.artist,
      order,
      published: payload.published ?? true,
    })
    .select('*')
    .single();
  throwIfDbError(error);

  return mapTrack(doc);
}

export async function updateTrack(
  id: string,
  payload: {
    title?: string;
    artist?: string;
    order?: number;
    published?: boolean;
  }
) {
  const supabase = getSupabaseClient();
  const snake = payloadToSnake(payload);
  const { data: doc, error } = await supabase
    .from('tracks')
    .update(snake)
    .eq('id', id)
    .select('*')
    .maybeSingle();
  throwIfDbError(error);

  if (!doc) {
    throw new AppError('Track not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return mapTrack(doc);
}

export async function reorderTracks(ids: string[]) {
  if (ids.length === 0) return [];
  const supabase = getSupabaseClient();
  await Promise.all(
    ids.map(async (id, index) => {
      const { error } = await supabase.from('tracks').update({ order: index }).eq('id', id);
      throwIfDbError(error);
    })
  );
  return listAdminTracks();
}

export async function uploadTrackAudio(id: string, file?: Express.Multer.File) {
  const supabase = getSupabaseClient();
  const { data: track, error: findErr } = await supabase
    .from('tracks')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  throwIfDbError(findErr);

  if (!track) {
    throw new AppError('Track not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  if (!file?.buffer) {
    throw new AppError('MP3 file is required', { statusCode: 400, code: 'INVALID_UPLOAD' });
  }
  if (!isValidMp3MagicBytes(file.buffer)) {
    throw new AppError('Invalid MP3 file: missing ID3 header or MPEG frame sync.', {
      statusCode: 400,
      code: 'INVALID_MP3_MAGIC',
    });
  }

  const now = new Date();
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const safeName = sanitizeMp3Filename(file.originalname);
  const key = `music/${year}/${month}/${crypto.randomUUID()}-${safeName}`;

  const storage = getStorageAdapter();
  const stored = await storage.put({
    buffer: file.buffer,
    key,
    mimeType: 'audio/mpeg',
  });

  if (track.audio_storage_key) {
    await storage.remove(track.audio_storage_key);
  }

  const { data: updated, error: updErr } = await supabase
    .from('tracks')
    .update({
      audio_url: stored.url,
      audio_storage_key: stored.storageKey,
      audio_size: file.buffer.length,
    })
    .eq('id', id)
    .select('*')
    .single();
  throwIfDbError(updErr);

  return mapTrack(updated);
}

export async function uploadTrackCover(id: string, file?: Express.Multer.File) {
  const supabase = getSupabaseClient();
  const { data: track, error: findErr } = await supabase
    .from('tracks')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  throwIfDbError(findErr);

  if (!track) {
    throw new AppError('Track not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  if (!file?.buffer) {
    throw new AppError('Thumbnail image is required', {
      statusCode: 400,
      code: 'INVALID_UPLOAD',
    });
  }
  if (!isValidThumbnailMagicBytes(file.buffer)) {
    throw new AppError('Invalid thumbnail image: unsupported or corrupted file header.', {
      statusCode: 400,
      code: 'INVALID_THUMBNAIL_MAGIC',
    });
  }

  let processedBuffer: Buffer;
  try {
    processedBuffer = await sharp(file.buffer)
      .rotate()
      .resize({ width: 800, height: 800, fit: 'cover' })
      .webp({ quality: 84 })
      .toBuffer();
  } catch {
    throw new AppError('Invalid or corrupted thumbnail image', {
      statusCode: 400,
      code: 'INVALID_UPLOAD',
    });
  }

  const now = new Date();
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const key = `music/${year}/${month}/${crypto.randomUUID()}-cover.webp`;

  const storage = getStorageAdapter();
  const stored = await storage.put({
    buffer: processedBuffer,
    key,
    mimeType: 'image/webp',
  });

  if (track.thumbnail_storage_key) {
    await storage.remove(track.thumbnail_storage_key);
  }

  const { data: updated, error: updErr } = await supabase
    .from('tracks')
    .update({
      thumbnail_url: stored.url,
      thumbnail_storage_key: stored.storageKey,
    })
    .eq('id', id)
    .select('*')
    .single();
  throwIfDbError(updErr);

  return mapTrack(updated);
}

export async function deleteTrack(id: string) {
  const supabase = getSupabaseClient();
  const { data: track, error: findErr } = await supabase
    .from('tracks')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  throwIfDbError(findErr);

  if (!track) {
    throw new AppError('Track not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  const storage = getStorageAdapter();
  await Promise.all([
    track.audio_storage_key ? storage.remove(track.audio_storage_key) : Promise.resolve(),
    track.thumbnail_storage_key ? storage.remove(track.thumbnail_storage_key) : Promise.resolve(),
  ]);

  const { error: delErr } = await supabase.from('tracks').delete().eq('id', id);
  throwIfDbError(delErr);

  return { deleted: true };
}
