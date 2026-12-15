import 'dotenv/config';
import crypto from 'node:crypto';
import { getSupabaseClient } from '../config/supabase.js';
import { logger } from '../config/logger.js';

/**
 * Deterministic UUID v5-like mapping from a MongoDB 24-hex ObjectId string.
 * Ensures idempotent re-runs and preserves all foreign-key references across tables.
 */
export function objectIdToUuid(objectId: unknown): string | null {
  if (!objectId) return null;
  const raw = String(objectId).trim();
  if (!raw) return null;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw)) {
    return raw.toLowerCase();
  }
  const hash = crypto.createHash('sha1').update(`dwiscript-mongo-oid:${raw}`).digest();
  hash[6] = (hash[6] & 0x0f) | 0x50;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

async function main() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI is required to read source MongoDB data');
  }

  // Dynamic import so production server runtime never requires mongoose
  const mongoosePkg = 'mongoose';
  const mongooseModule = (await import(mongoosePkg)) as any;
  const mongoose = mongooseModule.default;

  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10_000 });
  const db = mongoose.connection.db;
  if (!db) throw new Error('MongoDB connection db handle unavailable');

  const supabase = getSupabaseClient();
  const report: Array<{ collection: string; mongoCount: number; migrated: number }> = [];

  async function migrateCollection(
    collectionName: string,
    tableName: string,
    conflictCol: string,
    transform: (doc: any) => Record<string, unknown>
  ) {
    const docs = await db!.collection(collectionName).find({}).toArray();
    if (docs.length === 0) {
      report.push({ collection: collectionName, mongoCount: 0, migrated: 0 });
      return;
    }

    const rows = docs.map(transform);
    const BATCH = 200;
    let migrated = 0;
    for (let i = 0; i < rows.length; i += BATCH) {
      const slice = rows.slice(i, i + BATCH);
      const { error } = await supabase
        .from(tableName)
        .upsert(slice, { onConflict: conflictCol });
      if (error) {
        throw new Error(`Failed migrating ${collectionName} -> ${tableName}: ${error.message}`);
      }
      migrated += slice.length;
    }
    report.push({ collection: collectionName, mongoCount: docs.length, migrated });
  }

  // 1. Users & Media first (FK parents)
  await migrateCollection('users', 'users', 'id', (d) => ({
    id: objectIdToUuid(d._id),
    email: String(d.email || '').toLowerCase(),
    password_hash: d.passwordHash,
    name: d.name || 'Owner',
    role: d.role || 'owner',
    last_login_at: d.lastLoginAt ? new Date(d.lastLoginAt).toISOString() : null,
    created_at: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
    updated_at: d.updatedAt ? new Date(d.updatedAt).toISOString() : new Date().toISOString(),
  }));

  await migrateCollection('media', 'media', 'id', (d) => ({
    id: objectIdToUuid(d._id),
    filename: d.filename,
    original_name: d.originalName || d.filename,
    mime_type: d.mimeType || 'image/webp',
    size_bytes: Number(d.sizeBytes ?? 0),
    width: Number(d.width ?? 0),
    height: Number(d.height ?? 0),
    url: d.url,
    storage_key: d.storageKey,
    provider: d.provider || 'local',
    alt: d.alt || '',
    uploaded_by: objectIdToUuid(d.uploadedBy),
    created_at: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
  }));

  await migrateCollection('profiles', 'profiles', 'singleton_key', (d) => ({
    id: objectIdToUuid(d._id),
    singleton_key: 'default',
    full_name: d.fullName || '',
    headline: d.headline ?? '',
    subheadline: d.subheadline ?? '',
    bio_short: d.bioShort ?? '',
    bio_paragraphs: d.bioParagraphs ?? [],
    location: d.location || 'Banjarmasin, ID',
    timezone: d.timezone || 'Asia/Makassar',
    open_for_work: Boolean(d.openForWork ?? true),
    id_enabled: Boolean(d.idEnabled ?? true),
    availability_label: d.availabilityLabel ?? 'Available for freelance',
    email: String(d.email || '').toLowerCase(),
    avatar_media_id: objectIdToUuid(d.avatarMediaId),
    hero_image_media_id: objectIdToUuid(d.heroImageMediaId),
    about_back_image_media_id: objectIdToUuid(d.aboutBackImageMediaId),
    setup_image_media_id: objectIdToUuid(d.setupImageMediaId),
    setup_devices: Array.isArray(d.setupDevices) ? d.setupDevices : [],
    cv_url: d.cvUrl || '',
    cv_file_name: d.cvFileName || '',
    socials: Array.isArray(d.socials) ? d.socials : [],
  }));

  await migrateCollection('projects', 'projects', 'id', (d) => ({
    id: objectIdToUuid(d._id),
    title: d.title,
    slug: String(d.slug || '').toLowerCase(),
    summary: d.summary,
    content: d.content ?? '',
    category: d.category || 'web-app',
    cover_media_id: objectIdToUuid(d.coverMediaId),
    gallery_media_ids: Array.isArray(d.galleryMediaIds)
      ? d.galleryMediaIds.map(objectIdToUuid).filter(Boolean)
      : [],
    tags: Array.isArray(d.tags) ? d.tags : [],
    stack: Array.isArray(d.stack) ? d.stack : [],
    year: Number(d.year || 2025),
    role: d.role ?? '',
    links: d.links ?? { live: '', repo: '' },
    order: Number(d.order ?? 0),
    featured: Boolean(d.featured),
    status: d.status || 'draft',
  }));

  await migrateCollection('works', 'works', 'id', (d) => ({
    id: objectIdToUuid(d._id),
    title: d.title,
    slug: String(d.slug || '').toLowerCase(),
    category: d.category,
    year: String(d.year || ''),
    short_description: d.shortDescription ?? '',
    description: d.description ?? '',
    image: d.image,
    tone: d.tone || '#cfcfcf',
    stack: Array.isArray(d.stack) ? d.stack : [],
    live_url: d.liveUrl || '',
    repo_url: d.repoUrl || '',
    featured: Boolean(d.featured),
    published: Boolean(d.published ?? true),
    order: Number(d.order ?? 0),
  }));

  await migrateCollection('experiences', 'experiences', 'id', (d) => ({
    id: objectIdToUuid(d._id),
    role: d.role,
    company: d.company,
    location: d.location || '',
    period_label: d.periodLabel || '',
    start_date: d.startDate ? new Date(d.startDate).toISOString() : null,
    end_date: d.endDate ? new Date(d.endDate).toISOString() : null,
    is_current: Boolean(d.isCurrent),
    summary: d.summary,
    description: d.description ?? '',
    stack: Array.isArray(d.stack) ? d.stack : [],
    order: Number(d.order ?? 0),
    status: d.status || 'published',
  }));

  await migrateCollection('education', 'education', 'id', (d) => ({
    id: objectIdToUuid(d._id),
    institution: d.institution,
    title: d.title,
    kind: d.kind || 'degree',
    period_label: d.periodLabel || '',
    description: d.description ?? '',
    order: Number(d.order ?? 0),
    status: d.status || 'published',
  }));

  await migrateCollection('skills', 'skills', 'id', (d) => ({
    id: objectIdToUuid(d._id),
    name: d.name,
    group: d.group || 'frontend',
    level: d.level || 'proficient',
    icon: d.icon || '',
    order: Number(d.order ?? 0),
    show_in_marquee: Boolean(d.showInMarquee),
  }));

  await migrateCollection('creative_items', 'creative_items', 'id', (d) => ({
    id: objectIdToUuid(d._id),
    title: d.title,
    slug: String(d.slug || '').toLowerCase(),
    kind: d.kind,
    summary: d.summary ?? '',
    route_path: d.routePath,
    thumbnail_url: d.thumbnailUrl || '',
    cover_media_id: objectIdToUuid(d.coverMediaId),
    order: Number(d.order ?? 0),
    status: d.status || 'published',
  }));

  await migrateCollection('availability', 'availability', 'singleton_key', (d) => ({
    id: objectIdToUuid(d._id),
    singleton_key: 'default',
    timezone: d.timezone || 'Asia/Makassar',
    slot_duration_min: Number(d.slotDurationMin ?? 30),
    buffer_min: Number(d.bufferMin ?? 0),
    max_days_ahead: Number(d.maxDaysAhead ?? 30),
    weekly_rules: Array.isArray(d.weeklyRules) ? d.weeklyRules : [],
    blocked_dates: Array.isArray(d.blockedDates) ? d.blockedDates : [],
  }));

  await migrateCollection('bookings', 'bookings', 'id', (d) => ({
    id: objectIdToUuid(d._id),
    start: d.start ? new Date(d.start).toISOString() : null,
    end: d.end ? new Date(d.end).toISOString() : null,
    visitor_timezone: d.visitorTimezone || 'Asia/Makassar',
    name: d.name,
    email: String(d.email || '').toLowerCase(),
    topic: d.topic,
    status: d.status || 'pending',
    meeting_url: d.meetingUrl || '',
    admin_note: d.adminNote || '',
  }));

  await migrateCollection('knowledge_docs', 'knowledge_docs', 'id', (d) => ({
    id: objectIdToUuid(d._id),
    slug: d.slug || null,
    title: d.title || '',
    title_en: d.titleEn || '',
    title_id: d.titleId || '',
    category: d.category || 'general',
    content: d.content || '',
    content_en: d.contentEn || '',
    content_id: d.contentId || '',
    keywords: d.keywords || '',
    tags: Array.isArray(d.tags) ? d.tags : [],
    source: d.source || 'admin',
    is_active: Boolean(d.isActive ?? true),
  }));

  await migrateCollection('chat_sessions', 'chat_sessions', 'session_id', (d) => ({
    id: objectIdToUuid(d._id),
    session_id: d.sessionId,
    ip: d.ip || 'unknown',
    country: d.country || 'Local',
    region: d.region || '',
    city: d.city || 'Unknown',
    user_agent: d.userAgent || '',
    lang: d.lang || 'en',
    created_at: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
    last_message_at: d.lastMessageAt
      ? new Date(d.lastMessageAt).toISOString()
      : new Date().toISOString(),
  }));

  await migrateCollection('chat_messages', 'chat_messages', 'id', (d) => ({
    id: objectIdToUuid(d._id),
    session_id: d.sessionId,
    role: d.role,
    content: d.content,
    used_knowledge: Boolean(d.usedKnowledge),
    sources: Array.isArray(d.sources) ? d.sources : [],
    model: d.model || '',
    lang: d.lang || 'en',
    latency_ms: Number(d.latencyMs ?? 0),
    created_at: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
  }));

  await migrateCollection('assets_3d', 'assets_3d', 'id', (d) => ({
    id: objectIdToUuid(d._id),
    title: d.title,
    slug: String(d.slug || '').toLowerCase(),
    description: d.description ?? '',
    category: d.category ?? 'Props',
    tags: Array.isArray(d.tags) ? d.tags : [],
    glb_url: d.glbUrl ?? null,
    glb_storage_key: d.glbStorageKey ?? null,
    glb_size: d.glbSize ?? null,
    poster_url: d.posterUrl ?? null,
    poster_storage_key: d.posterStorageKey ?? null,
    order: Number(d.order ?? 0),
    published: Boolean(d.published ?? true),
  }));

  await migrateCollection('tracks', 'tracks', 'id', (d) => ({
    id: objectIdToUuid(d._id),
    title: d.title,
    artist: d.artist,
    thumbnail_url: d.thumbnailUrl ?? null,
    thumbnail_storage_key: d.thumbnailStorageKey ?? null,
    audio_url: d.audioUrl ?? null,
    audio_storage_key: d.audioStorageKey ?? null,
    audio_size: d.audioSize ?? null,
    order: Number(d.order ?? 0),
    published: Boolean(d.published ?? true),
    seed_key: d.seedKey ?? null,
  }));

  logger.info({ report }, 'MongoDB -> Supabase PostgreSQL migration complete');
  await mongoose.disconnect();
}

main().catch((err) => {
  logger.error({ err }, 'Migration failed');
  process.exit(1);
});
