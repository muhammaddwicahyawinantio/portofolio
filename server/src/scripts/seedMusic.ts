import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { getSupabaseClient } from '../config/supabase.js';
import { logger } from '../config/logger.js';
import { throwIfDbError } from '../repositories/dbErrors.js';
import { getStorageAdapter } from '../services/storage/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SEED_MUSIC_DIR = path.resolve(__dirname, '../../seed-assets/music');

export const DUMMY_TRACKS = [
  {
    seedKey: 'dummy-1',
    slug: 'midnight-compile',
    title: 'Midnight Compile',
    artist: 'Neon Static',
    order: 1,
  },
  {
    seedKey: 'dummy-2',
    slug: 'soft-reboot',
    title: 'Soft Reboot',
    artist: 'Paper Moons',
    order: 2,
  },
  {
    seedKey: 'dummy-3',
    slug: 'merge-conflict-blues',
    title: 'Merge Conflict Blues',
    artist: 'The Debounce',
    order: 3,
  },
  {
    seedKey: 'dummy-4',
    slug: 'coffee-and-console',
    title: 'Coffee & Console',
    artist: 'Lo-Fi Lanterns',
    order: 4,
  },
] as const;

async function readOptionalFile(filePath: string): Promise<Buffer | null> {
  try {
    return await fs.readFile(filePath);
  } catch {
    return null;
  }
}

export async function seedDummyMusic({ remove = false }: { remove?: boolean } = {}) {
  const storage = getStorageAdapter();
  const supabase = getSupabaseClient();

  if (remove) {
    const { data: dummyDocs, error } = await supabase
      .from('tracks')
      .select('id, audio_storage_key, thumbnail_storage_key')
      .not('seed_key', 'is', null);
    throwIfDbError(error);

    for (const doc of dummyDocs || []) {
      if (doc.audio_storage_key) await storage.remove(doc.audio_storage_key);
      if (doc.thumbnail_storage_key) await storage.remove(doc.thumbnail_storage_key);
      await supabase.from('tracks').delete().eq('id', doc.id);
    }
    logger.info({ removedCount: (dummyDocs || []).length }, 'Dummy music tracks removed');
    return { removed: (dummyDocs || []).length, seeded: 0 };
  }

  let seeded = 0;

  for (const item of DUMMY_TRACKS) {
    const { data: existing, error: findErr } = await supabase
      .from('tracks')
      .select('id')
      .eq('seed_key', item.seedKey)
      .maybeSingle();
    throwIfDbError(findErr);
    if (existing) continue;

    const mp3Path = path.join(SEED_MUSIC_DIR, `${item.slug}.mp3`);
    const webpPath = path.join(SEED_MUSIC_DIR, `${item.slug}.webp`);

    const [mp3Buf, webpBuf] = await Promise.all([
      readOptionalFile(mp3Path),
      readOptionalFile(webpPath),
    ]);

    let audioUrl: string | null = null;
    let audioStorageKey: string | null = null;
    let audioSize: number | null = null;

    if (mp3Buf) {
      const storedAudio = await storage.put({
        buffer: mp3Buf,
        key: `seed/music/${item.slug}.mp3`,
        mimeType: 'audio/mpeg',
      });
      audioUrl = storedAudio.url;
      audioStorageKey = storedAudio.storageKey;
      audioSize = mp3Buf.length;
    } else {
      logger.warn({ mp3Path }, `Dummy MP3 missing for "${item.title}", seeding with audioUrl: null`);
    }

    let thumbnailUrl: string | null = null;
    let thumbnailStorageKey: string | null = null;

    if (webpBuf) {
      const storedThumb = await storage.put({
        buffer: webpBuf,
        key: `seed/music/${item.slug}.webp`,
        mimeType: 'image/webp',
      });
      thumbnailUrl = storedThumb.url;
      thumbnailStorageKey = storedThumb.storageKey;
    } else {
      logger.warn({ webpPath }, `Dummy thumbnail missing for "${item.title}", seeding with thumbnailUrl: null`);
    }

    const { error: insErr } = await supabase.from('tracks').insert({
      title: item.title,
      artist: item.artist,
      thumbnail_url: thumbnailUrl,
      thumbnail_storage_key: thumbnailStorageKey,
      audio_url: audioUrl,
      audio_storage_key: audioStorageKey,
      audio_size: audioSize,
      order: item.order,
      published: true,
      seed_key: item.seedKey,
    });
    throwIfDbError(insErr);
    seeded += 1;
  }

  logger.info({ seeded }, 'Dummy music seed complete (idempotent)');
  return { removed: 0, seeded };
}

if (
  process.argv[1] &&
  (process.argv[1].endsWith('seedMusic.js') || process.argv[1].endsWith('seedMusic.ts'))
) {
  const removeFlag = process.argv.includes('--remove');
  connectDatabase()
    .then(() => seedDummyMusic({ remove: removeFlag }))
    .then(() => disconnectDatabase())
    .then(() => process.exit(0))
    .catch((err) => {
      logger.error({ err }, 'Music seed failed');
      process.exit(1);
    });
}
