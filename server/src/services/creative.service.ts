import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { getSupabaseClient } from '../config/supabase.js';
import { throwIfDbError } from '../repositories/dbErrors.js';
import { mapCreativeItem } from '../repositories/mappers.js';
import { AppError } from '../utils/AppError.js';

export interface PublicGameCatalogItem {
  id: 'sniper-scope' | 'studio-run' | 'the-brave-knight';
  title: string;
  slug: string;
  category: 'Shooter' | 'Runner' | 'Action';
  runtime: 'sniper-canvas' | 'webgl2-engine';
  description: string;
  controlsHint: string;
  thumbnailUrl: string;
  bundleUrl?: string;
  artboard?: string;
  stateMachine?: string;
  routePath: string;
  order: number;
}

export const LEGACY_DELETED_GAME_SLUGS = [
  'pixel-runner',
  'block-stacker',
  'dodge',
  'vector-dodge',
  'platformer',
  'runner',
  'shooter',
] as const;

export const PUBLIC_GAMES_CATALOG: readonly PublicGameCatalogItem[] = [
  {
    id: 'sniper-scope',
    title: 'Sniper Scope',
    slug: 'sniper-scope',
    category: 'Shooter',
    runtime: 'sniper-canvas',
    description:
      'Full-screen precision rifle scope range with lit green mil-dot reticle, breathing sway, fracturing glass bottles, steel plates, and synthesized acoustics.',
    controlsHint:
      'Mouse/drag to aim · Click/tap/Space to fire · Scroll/+/- to zoom (1x–5x) · Hold Shift to steady',
    thumbnailUrl: '/game-thumbs/thumbnail-snipergame.png',
    routePath: '/game?play=sniper-scope',
    order: 1,
  },
  {
    id: 'studio-run',
    title: 'Studio Run',
    slug: 'studio-run',
    category: 'Runner',
    runtime: 'webgl2-engine',
    description:
      'Interactive side-scrolling studio adventure powered by GPU WebGL2 vector graphics, nested scenes, and spatial audio.',
    controlsHint: 'Click / tap / keyboard inside stage to interact · Press Fullscreen for 1080p view',
    thumbnailUrl: '/game-thumbs/thumbnail-studio-run.png',
    bundleUrl: '/api/games/studio-run/bundle',
    artboard: 'Control',
    stateMachine: 'STATE MACHINE',
    routePath: '/game?play=studio-run',
    order: 2,
  },
  {
    id: 'the-brave-knight',
    title: 'The Brave Knight',
    slug: 'the-brave-knight',
    category: 'Action',
    runtime: 'webgl2-engine',
    description:
      'Interactive boss-fight mini-game against Big Mon driven by real-time state machines, sword & bow combat hitboxes, and falling stone hazards.',
    controlsHint: 'Click / tap combat icons & levers inside stage · Press Fullscreen for immersive view',
    thumbnailUrl: '/game-thumbs/thumbnail-the-brave-knight.png',
    bundleUrl: '/api/games/the-brave-knight/bundle',
    artboard: 'Main artboard',
    stateMachine: 'State Machine 1',
    routePath: '/game?play=the-brave-knight',
    order: 3,
  },
];

const PRIVATE_GAME_FILES: Record<string, string> = {
  'studio-run': 'studio-run.riv',
  'the-brave-knight': 'the-brave-knight.riv',
};

const CREATIVE_CACHE_TTL_MS = 60_000;

let cachedCreativeItems: unknown[] | null = null;
let cachedCreativeExpiresAt = 0;

export function invalidateCreativeCache(): void {
  cachedCreativeItems = null;
  cachedCreativeExpiresAt = 0;
}

export function listPublicGames(): readonly PublicGameCatalogItem[] {
  return PUBLIC_GAMES_CATALOG;
}

function resolvePrivateGamePath(fileName: string): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'private/games', fileName),
    path.resolve(process.cwd(), '../server/private/games', fileName),
    path.resolve(process.cwd(), 'server/private/games', fileName),
  ];
  return candidates.find((p) => fs.existsSync(p)) ?? null;
}

export async function getObfuscatedGameBundle(
  slug: string
): Promise<{ payload: Buffer; seed: string }> {
  const fileName = PRIVATE_GAME_FILES[slug];
  if (!fileName) {
    throw new AppError('Game bundle not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  const filePath = resolvePrivateGamePath(fileName);
  if (!filePath) {
    throw new AppError('Game bundle file missing', { statusCode: 404, code: 'NOT_FOUND' });
  }

  const raw = await fs.promises.readFile(filePath);
  const key = crypto.randomBytes(32);
  const payload = Buffer.allocUnsafe(raw.length);
  for (let i = 0; i < raw.length; i++) {
    payload[i] = raw[i] ^ key[i & 31];
  }

  return {
    payload,
    seed: key.toString('base64'),
  };
}

export async function listPublicCreativeItems(): Promise<unknown[]> {
  const now = Date.now();
  if (cachedCreativeItems && now < cachedCreativeExpiresAt) {
    return cachedCreativeItems;
  }

  const supabase = getSupabaseClient();
  const { data: rows, error } = await supabase
    .from('creative_items')
    .select('*, cover:media!creative_items_cover_media_id_fkey(id, url, alt)')
    .eq('status', 'published')
    .order('order', { ascending: true });
  throwIfDbError(error);

  const legacySet = new Set<string>(LEGACY_DELETED_GAME_SLUGS);
  const items = (rows || [])
    .filter((row) => !legacySet.has(row.slug))
    .map(mapCreativeItem);

  cachedCreativeItems = items;
  cachedCreativeExpiresAt = now + CREATIVE_CACHE_TTL_MS;
  return items;
}
