import crypto from 'node:crypto';
import sharp from 'sharp';
import { Media, Profile, Project, CreativeItem } from '../models/index.js';
import { getStorageAdapter } from './storage/index.js';
import { AppError } from '../utils/AppError.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';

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

  const media = await Media.create({
    filename,
    originalName: file.originalname || filename,
    mimeType: 'image/webp',
    sizeBytes: info.size,
    width: info.width,
    height: info.height,
    url: stored.url,
    storageKey: stored.storageKey,
    provider: storage.provider,
    alt,
    uploadedBy,
  });

  return media.toObject();
}

export async function listMedia(query: { page?: string | number; limit?: string | number; q?: string } = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter: Record<string, unknown> = {};
  if (typeof query.q === 'string' && query.q.trim()) {
    const regex = new RegExp(query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ originalName: regex }, { alt: regex }, { filename: regex }];
  }

  const [items, total] = await Promise.all([
    Media.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Media.countDocuments(filter),
  ]);

  return { data: items, meta: buildPaginationMeta({ page, limit, total }) };
}

export async function updateMedia(id: string, { alt }: { alt: string }) {
  const updated = await Media.findByIdAndUpdate(id, { alt }, { returnDocument: 'after' }).lean();
  if (!updated) {
    throw new AppError('Media not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return updated;
}

export async function deleteMedia(id: string) {
  const media = await Media.findById(id);
  if (!media) {
    throw new AppError('Media not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  const storage = getStorageAdapter();
  await storage.remove(media.storageKey);

  await Promise.all([
    Profile.updateMany({ avatarMediaId: media._id }, { $set: { avatarMediaId: null } }),
    Project.updateMany({ coverMediaId: media._id }, { $set: { coverMediaId: null } }),
    Project.updateMany({ galleryMediaIds: media._id }, { $pull: { galleryMediaIds: media._id } }),
    CreativeItem.updateMany({ coverMediaId: media._id }, { $set: { coverMediaId: null } }),
    media.deleteOne(),
  ]);

  return { deleted: true };
}
