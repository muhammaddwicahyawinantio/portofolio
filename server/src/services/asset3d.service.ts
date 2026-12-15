import crypto from 'node:crypto';
import sharp from 'sharp';
import { Asset3D } from '../models/index.js';
import { getStorageAdapter } from './storage/index.js';
import { AppError } from '../utils/AppError.js';
import { slugify } from '../utils/slugify.js';
import { isValidGlbMagicBytes, sanitizeGlbFilename } from '../middleware/upload.js';

export async function listPublicAssets3D() {
  return Asset3D.find({ published: true }).sort({ order: 1, createdAt: -1 }).lean();
}

export async function listAdminAssets3D() {
  return Asset3D.find().sort({ order: 1, createdAt: -1 }).lean();
}

async function resolveUniqueSlug(baseInput: string, excludeId?: string) {
  const base = slugify(baseInput) || `asset-${Date.now()}`;
  let candidate = base;
  let suffix = 2;
  while (true) {
    const existing = await Asset3D.findOne({
      slug: candidate,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    })
      .select('_id')
      .lean();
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
  const slug = await resolveUniqueSlug(payload.slug || payload.title);
  let order = payload.order;
  if (order === undefined || order === 0) {
    const last = await Asset3D.findOne().sort({ order: -1 }).select('order').lean();
    order = last ? (last.order ?? 0) + 1 : 0;
  }
  const doc = await Asset3D.create({
    title: payload.title,
    slug,
    description: payload.description ?? '',
    category: payload.category ?? 'Props',
    tags: payload.tags ?? [],
    order,
    published: payload.published ?? true,
  });
  return doc.toObject();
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
  const doc = await Asset3D.findByIdAndUpdate(id, updateData, {
    returnDocument: 'after',
    runValidators: true,
  }).lean();
  if (!doc) {
    throw new AppError('Asset3D not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return doc;
}

export async function reorderAssets3D(ids: string[]) {
  if (ids.length === 0) return [];
  const ops = ids.map((id, index) => ({
    updateOne: {
      filter: { _id: id },
      update: { $set: { order: index } },
    },
  }));
  await Asset3D.bulkWrite(ops);
  return listAdminAssets3D();
}

export async function uploadAsset3DGlb(id: string, file?: Express.Multer.File) {
  const asset = await Asset3D.findById(id);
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

  if (asset.glbStorageKey) {
    await storage.remove(asset.glbStorageKey);
  }

  asset.glbUrl = stored.url;
  asset.glbStorageKey = stored.storageKey;
  asset.glbSize = file.buffer.length;
  await asset.save();

  return asset.toObject();
}

export async function uploadAsset3DPoster(id: string, file?: Express.Multer.File) {
  const asset = await Asset3D.findById(id);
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

  if (asset.posterStorageKey) {
    await storage.remove(asset.posterStorageKey);
  }

  asset.posterUrl = stored.url;
  asset.posterStorageKey = stored.storageKey;
  await asset.save();

  return asset.toObject();
}

export async function deleteAsset3D(id: string) {
  const asset = await Asset3D.findById(id);
  if (!asset) {
    throw new AppError('Asset3D not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  const storage = getStorageAdapter();
  await Promise.all([
    asset.glbStorageKey ? storage.remove(asset.glbStorageKey) : Promise.resolve(),
    asset.posterStorageKey ? storage.remove(asset.posterStorageKey) : Promise.resolve(),
  ]);

  await asset.deleteOne();
  return { deleted: true };
}
