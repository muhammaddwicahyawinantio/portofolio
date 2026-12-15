import fs from 'node:fs/promises';
import path from 'node:path';
import { Profile } from '../models/index.js';
import { env } from '../config/env.js';
import { isValidPdfMagicBytes, sanitizePdfFilename } from '../middleware/upload.js';
import { AppError } from '../utils/AppError.js';

function serializeProfile(doc: any) {
  if (!doc) return null;
  const {
    avatarMediaId,
    heroImageMediaId,
    aboutBackImageMediaId,
    setupImageMediaId,
    ...rest
  } = doc;
  const avatar =
    avatarMediaId && typeof avatarMediaId === 'object' && avatarMediaId.url
      ? { _id: avatarMediaId._id, url: avatarMediaId.url, alt: avatarMediaId.alt || '' }
      : null;
  const heroImage =
    heroImageMediaId && typeof heroImageMediaId === 'object' && heroImageMediaId.url
      ? { _id: heroImageMediaId._id, url: heroImageMediaId.url, alt: heroImageMediaId.alt || '' }
      : null;
  const aboutBackImage =
    aboutBackImageMediaId && typeof aboutBackImageMediaId === 'object' && aboutBackImageMediaId.url
      ? {
          _id: aboutBackImageMediaId._id,
          url: aboutBackImageMediaId.url,
          alt: aboutBackImageMediaId.alt || '',
        }
      : null;
  const setupImage =
    setupImageMediaId && typeof setupImageMediaId === 'object' && setupImageMediaId.url
      ? {
          _id: setupImageMediaId._id,
          url: setupImageMediaId.url,
          alt: setupImageMediaId.alt || '',
        }
      : null;

  return {
    ...rest,
    avatarMediaId: avatar ? avatar._id : avatarMediaId || null,
    avatar,
    heroImageMediaId: heroImage ? heroImage._id : heroImageMediaId || null,
    heroImage,
    aboutBackImageMediaId: aboutBackImage ? aboutBackImage._id : aboutBackImageMediaId || null,
    aboutBackImage,
    setupImageMediaId: setupImage ? setupImage._id : setupImageMediaId || null,
    setupImage,
  };
}

export async function getPublicProfile() {
  const doc = await Profile.findOne({ singletonKey: 'default' })
    .populate('avatarMediaId', 'url alt')
    .populate('heroImageMediaId', 'url alt')
    .populate('aboutBackImageMediaId', 'url alt')
    .populate('setupImageMediaId', 'url alt')
    .lean();
  if (!doc) {
    throw new AppError('Profile not configured yet', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return serializeProfile(doc);
}

export async function upsertProfile(payload: Record<string, unknown>) {
  const doc = await Profile.findOneAndUpdate(
    { singletonKey: 'default' },
    { ...payload, singletonKey: 'default' },
    { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true }
  )
    .populate('avatarMediaId', 'url alt')
    .populate('heroImageMediaId', 'url alt')
    .populate('aboutBackImageMediaId', 'url alt')
    .populate('setupImageMediaId', 'url alt')
    .lean();

  return serializeProfile(doc);
}

export async function updateProfileLanguage(idEnabled: boolean) {
  const doc = await Profile.findOneAndUpdate(
    { singletonKey: 'default' },
    { $set: { idEnabled } },
    { returnDocument: 'after' }
  )
    .populate('avatarMediaId', 'url alt')
    .populate('heroImageMediaId', 'url alt')
    .populate('aboutBackImageMediaId', 'url alt')
    .populate('setupImageMediaId', 'url alt')
    .lean();

  if (!doc) {
    throw new AppError('Profile not configured yet', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return serializeProfile(doc);
}

function getCvDir() {
  return path.resolve(process.cwd(), env.UPLOAD_DIR, 'cv');
}

async function removeCvFileIfExists(fileName?: string) {
  if (!fileName) return;
  const safeName = path.basename(fileName);
  try {
    await fs.unlink(path.join(getCvDir(), safeName));
  } catch (err: any) {
    if (err?.code !== 'ENOENT') throw err;
  }
}

export async function uploadProfileCv(file?: Express.Multer.File) {
  if (!file?.buffer) {
    throw new AppError('PDF file is required', { statusCode: 400, code: 'INVALID_PDF_FILE' });
  }
  if (!isValidPdfMagicBytes(file.buffer)) {
    throw new AppError('Invalid PDF file signature (expected %PDF- header).', {
      statusCode: 400,
      code: 'INVALID_PDF_FILE',
    });
  }

  const filename = sanitizePdfFilename(file.originalname);
  const cvDir = getCvDir();
  await fs.mkdir(cvDir, { recursive: true });

  const existing = await Profile.findOne({ singletonKey: 'default' }).lean();
  const prevName = (existing as { cvFileName?: string } | null)?.cvFileName;

  await fs.writeFile(path.join(cvDir, filename), file.buffer);
  if (prevName && prevName !== filename) {
    await removeCvFileIfExists(prevName);
  }

  return upsertProfile({
    cvUrl: `/${filename}`,
    cvFileName: filename,
  });
}

export async function removeProfileCv() {
  const existing = await Profile.findOne({ singletonKey: 'default' }).lean();
  const prevName = (existing as { cvFileName?: string } | null)?.cvFileName;
  await removeCvFileIfExists(prevName);

  return upsertProfile({
    cvUrl: '',
    cvFileName: '',
  });
}
