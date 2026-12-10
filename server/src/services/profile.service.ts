import { Profile } from '../models/index.js';
import { AppError } from '../utils/AppError.js';

function serializeProfile(doc: any) {
  if (!doc) return null;
  const { avatarMediaId, heroImageMediaId, ...rest } = doc;
  const avatar =
    avatarMediaId && typeof avatarMediaId === 'object' && avatarMediaId.url
      ? { _id: avatarMediaId._id, url: avatarMediaId.url, alt: avatarMediaId.alt || '' }
      : null;
  const heroImage =
    heroImageMediaId && typeof heroImageMediaId === 'object' && heroImageMediaId.url
      ? { _id: heroImageMediaId._id, url: heroImageMediaId.url, alt: heroImageMediaId.alt || '' }
      : null;

  return {
    ...rest,
    avatarMediaId: avatar ? avatar._id : avatarMediaId || null,
    avatar,
    heroImageMediaId: heroImage ? heroImage._id : heroImageMediaId || null,
    heroImage,
  };
}

export async function getPublicProfile() {
  const doc = await Profile.findOne({ singletonKey: 'default' })
    .populate('avatarMediaId', 'url alt')
    .populate('heroImageMediaId', 'url alt')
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
    .lean();

  return serializeProfile(doc);
}
