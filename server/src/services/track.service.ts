import crypto from 'node:crypto';
import sharp from 'sharp';
import { Track } from '../models/index.js';
import { getStorageAdapter } from './storage/index.js';
import { AppError } from '../utils/AppError.js';
import {
  isValidMp3MagicBytes,
  isValidThumbnailMagicBytes,
  sanitizeMp3Filename,
} from '../middleware/upload.js';

export async function listPublicTracks() {
  return Track.find({ published: true }).sort({ order: 1, createdAt: 1 }).lean();
}

export async function listAdminTracks() {
  return Track.find().sort({ order: 1, createdAt: 1 }).lean();
}

export async function createTrack(payload: {
  title: string;
  artist: string;
  order?: number;
  published?: boolean;
}) {
  let order = payload.order;
  if (order === undefined || order === 0) {
    const last = await Track.findOne().sort({ order: -1 }).select('order').lean();
    order = last ? (last.order ?? 0) + 1 : 0;
  }

  const doc = await Track.create({
    title: payload.title,
    artist: payload.artist,
    order,
    published: payload.published ?? true,
  });
  return doc.toObject();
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
  const doc = await Track.findByIdAndUpdate(id, payload, {
    returnDocument: 'after',
    runValidators: true,
  }).lean();
  if (!doc) {
    throw new AppError('Track not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return doc;
}

export async function reorderTracks(ids: string[]) {
  if (ids.length === 0) return [];
  await Track.bulkWrite(
    ids.map((id, index) => ({
      updateOne: {
        filter: { _id: id },
        update: { $set: { order: index } },
      },
    }))
  );
  return listAdminTracks();
}

export async function uploadTrackAudio(id: string, file?: Express.Multer.File) {
  const track = await Track.findById(id);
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

  if (track.audioStorageKey) {
    await storage.remove(track.audioStorageKey);
  }

  track.audioUrl = stored.url;
  track.audioStorageKey = stored.storageKey;
  track.audioSize = file.buffer.length;
  await track.save();

  return track.toObject();
}

export async function uploadTrackCover(id: string, file?: Express.Multer.File) {
  const track = await Track.findById(id);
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

  if (track.thumbnailStorageKey) {
    await storage.remove(track.thumbnailStorageKey);
  }

  track.thumbnailUrl = stored.url;
  track.thumbnailStorageKey = stored.storageKey;
  await track.save();

  return track.toObject();
}

export async function deleteTrack(id: string) {
  const track = await Track.findById(id);
  if (!track) {
    throw new AppError('Track not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  const storage = getStorageAdapter();
  await Promise.all([
    track.audioStorageKey ? storage.remove(track.audioStorageKey) : Promise.resolve(),
    track.thumbnailStorageKey ? storage.remove(track.thumbnailStorageKey) : Promise.resolve(),
  ]);

  await track.deleteOne();
  return { deleted: true };
}
