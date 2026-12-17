import fs from 'node:fs/promises';
import path from 'node:path';
import { getSupabaseClient } from '../config/supabase.js';
import { env } from '../config/env.js';
import { isValidPdfMagicBytes, sanitizePdfFilename } from '../middleware/upload.js';
import { AppError } from '../utils/AppError.js';
import { throwIfDbError } from '../repositories/dbErrors.js';
import { mapProfile, payloadToSnake } from '../repositories/mappers.js';

const PROFILE_SELECT =
  '*, avatar:media!profiles_avatar_media_id_fkey(id, url, alt), heroImage:media!profiles_hero_image_media_id_fkey(id, url, alt), aboutBackImage:media!profiles_about_back_image_media_id_fkey(id, url, alt), setupImage:media!profiles_setup_image_media_id_fkey(id, url, alt)';

export async function getPublicProfile() {
  const supabase = getSupabaseClient();
  const { data: doc, error } = await supabase
    .from('profiles')
    .select(PROFILE_SELECT)
    .eq('singleton_key', 'default')
    .maybeSingle();
  throwIfDbError(error);

  if (!doc) {
    throw new AppError('Profile not configured yet', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return mapProfile(doc);
}

export async function upsertProfile(payload: Record<string, unknown>) {
  const supabase = getSupabaseClient();
  const snake = payloadToSnake({ ...payload, singletonKey: 'default' });
  const { data: existing, error: findErr } = await supabase
    .from('profiles')
    .select('id')
    .eq('singleton_key', 'default')
    .maybeSingle();
  throwIfDbError(findErr);

  if (existing) {
    const { data: doc, error } = await supabase
      .from('profiles')
      .update(snake)
      .eq('singleton_key', 'default')
      .select(PROFILE_SELECT)
      .single();
    throwIfDbError(error);
    return mapProfile(doc);
  }

  const { data: doc, error } = await supabase
    .from('profiles')
    .insert(snake)
    .select(PROFILE_SELECT)
    .single();
  throwIfDbError(error);

  return mapProfile(doc);
}

export async function updateProfileLanguage(idEnabled: boolean) {
  const supabase = getSupabaseClient();
  const { data: doc, error } = await supabase
    .from('profiles')
    .update({ id_enabled: idEnabled })
    .eq('singleton_key', 'default')
    .select(PROFILE_SELECT)
    .maybeSingle();
  throwIfDbError(error);

  if (!doc) {
    throw new AppError('Profile not configured yet', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return mapProfile(doc);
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

  const supabase = getSupabaseClient();
  const { data: existing, error } = await supabase
    .from('profiles')
    .select('cv_file_name')
    .eq('singleton_key', 'default')
    .maybeSingle();
  throwIfDbError(error);

  const prevName = existing?.cv_file_name as string | undefined;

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
  const supabase = getSupabaseClient();
  const { data: existing, error } = await supabase
    .from('profiles')
    .select('cv_file_name')
    .eq('singleton_key', 'default')
    .maybeSingle();
  throwIfDbError(error);

  const prevName = existing?.cv_file_name as string | undefined;
  await removeCvFileIfExists(prevName);

  return upsertProfile({
    cvUrl: '',
    cvFileName: '',
  });
}
