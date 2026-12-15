export interface MediaRefDto {
  _id: string;
  url: string;
  alt: string;
}

export function mapMediaRef(row: any): MediaRefDto | null {
  if (!row || typeof row !== 'object' || !row.url) return null;
  return {
    _id: row.id,
    url: row.url,
    alt: row.alt ?? '',
  };
}

export function mapUser(row: any) {
  if (!row) return null;
  return {
    _id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    lastLoginAt: row.last_login_at ? new Date(row.last_login_at) : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapMedia(row: any) {
  if (!row) return null;
  return {
    _id: row.id,
    filename: row.filename,
    originalName: row.original_name,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    width: row.width ?? 0,
    height: row.height ?? 0,
    url: row.url,
    storageKey: row.storage_key,
    provider: row.provider,
    alt: row.alt ?? '',
    uploadedBy: row.uploaded_by ?? null,
    createdAt: row.created_at,
  };
}

export function mapProfile(row: any) {
  if (!row) return null;
  const avatar = mapMediaRef(row.avatar);
  const heroImage = mapMediaRef(row.heroImage);
  const aboutBackImage = mapMediaRef(row.aboutBackImage);
  const setupImage = mapMediaRef(row.setupImage);

  return {
    _id: row.id,
    singletonKey: row.singleton_key,
    fullName: row.full_name,
    headline: row.headline,
    subheadline: row.subheadline ?? '',
    bioShort: row.bio_short ?? '',
    bioParagraphs: row.bio_paragraphs ?? [],
    location: row.location,
    timezone: row.timezone,
    openForWork: row.open_for_work,
    idEnabled: row.id_enabled,
    availabilityLabel: row.availability_label ?? 'Available for freelance',
    email: row.email,
    avatarMediaId: avatar ? avatar._id : row.avatar_media_id ?? null,
    avatar,
    heroImageMediaId: heroImage ? heroImage._id : row.hero_image_media_id ?? null,
    heroImage,
    aboutBackImageMediaId: aboutBackImage ? aboutBackImage._id : row.about_back_image_media_id ?? null,
    aboutBackImage,
    setupImageMediaId: setupImage ? setupImage._id : row.setup_image_media_id ?? null,
    setupImage,
    setupDevices: row.setup_devices ?? [],
    cvUrl: row.cv_url ?? '',
    cvFileName: row.cv_file_name ?? '',
    socials: row.socials ?? [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapProject(row: any, galleryRows?: any[]) {
  if (!row) return null;
  const cover = mapMediaRef(row.cover);
  const gallery = Array.isArray(galleryRows)
    ? galleryRows.map(mapMediaRef).filter((m): m is MediaRefDto => Boolean(m))
    : [];

  return {
    _id: row.id,
    title: row.title,
    slug: row.slug,
    summary: row.summary,
    content: row.content ?? '',
    category: row.category,
    coverMediaId: cover ? cover._id : row.cover_media_id ?? null,
    cover,
    galleryMediaIds: gallery.length > 0 ? gallery.map((g) => g._id) : row.gallery_media_ids ?? [],
    gallery,
    tags: row.tags ?? [],
    stack: row.stack ?? [],
    year: row.year,
    role: row.role ?? '',
    links: row.links ?? { live: '', repo: '' },
    order: row.order ?? 0,
    featured: Boolean(row.featured),
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapWork(row: any) {
  if (!row) return null;
  return {
    _id: row.id,
    title: row.title,
    slug: row.slug,
    category: row.category,
    year: row.year,
    shortDescription: row.short_description ?? '',
    description: row.description ?? '',
    image: row.image,
    tone: row.tone ?? '#cfcfcf',
    stack: row.stack ?? [],
    liveUrl: row.live_url ?? '',
    repoUrl: row.repo_url ?? '',
    featured: Boolean(row.featured),
    published: Boolean(row.published),
    order: row.order ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapExperience(row: any) {
  if (!row) return null;
  return {
    _id: row.id,
    role: row.role,
    company: row.company,
    location: row.location ?? '',
    periodLabel: row.period_label,
    startDate: row.start_date ?? null,
    endDate: row.end_date ?? null,
    isCurrent: Boolean(row.is_current),
    summary: row.summary,
    description: row.description ?? '',
    stack: row.stack ?? [],
    order: row.order ?? 0,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapEducation(row: any) {
  if (!row) return null;
  return {
    _id: row.id,
    institution: row.institution,
    title: row.title,
    kind: row.kind,
    periodLabel: row.period_label,
    description: row.description ?? '',
    order: row.order ?? 0,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapSkill(row: any) {
  if (!row) return null;
  return {
    _id: row.id,
    name: row.name,
    group: row.group,
    level: row.level,
    icon: row.icon ?? '',
    order: row.order ?? 0,
    showInMarquee: Boolean(row.show_in_marquee),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapCreativeItem(row: any) {
  if (!row) return null;
  const cover = mapMediaRef(row.cover);
  return {
    _id: row.id,
    title: row.title,
    slug: row.slug,
    kind: row.kind,
    summary: row.summary ?? '',
    routePath: row.route_path,
    thumbnailUrl: row.thumbnail_url ?? '',
    coverMediaId: cover ? cover._id : row.cover_media_id ?? null,
    ...(cover ? { cover } : {}),
    order: row.order ?? 0,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapAvailability(row: any) {
  if (!row) return null;
  return {
    _id: row.id,
    singletonKey: row.singleton_key,
    timezone: row.timezone,
    slotDurationMin: row.slot_duration_min,
    bufferMin: row.buffer_min,
    maxDaysAhead: row.max_days_ahead,
    weeklyRules: row.weekly_rules ?? [],
    blockedDates: row.blocked_dates ?? [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapBooking(row: any) {
  if (!row) return null;
  return {
    _id: row.id,
    start: row.start ? new Date(row.start) : null,
    end: row.end ? new Date(row.end) : null,
    visitorTimezone: row.visitor_timezone,
    name: row.name,
    email: row.email,
    topic: row.topic,
    status: row.status,
    meetingUrl: row.meeting_url ?? '',
    adminNote: row.admin_note ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapKnowledgeDoc(row: any) {
  if (!row) return null;
  return {
    _id: row.id,
    slug: row.slug ?? undefined,
    title: row.title ?? '',
    titleEn: row.title_en ?? '',
    titleId: row.title_id ?? '',
    category: row.category,
    content: row.content ?? '',
    contentEn: row.content_en ?? '',
    contentId: row.content_id ?? '',
    keywords: row.keywords ?? '',
    tags: row.tags ?? [],
    source: row.source,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapChatSession(row: any) {
  if (!row) return null;
  return {
    _id: row.id,
    sessionId: row.session_id,
    ip: row.ip,
    country: row.country,
    region: row.region ?? '',
    city: row.city,
    userAgent: row.user_agent ?? '',
    lang: row.lang,
    createdAt: row.created_at,
    lastMessageAt: row.last_message_at,
  };
}

export function mapChatMessage(row: any) {
  if (!row) return null;
  return {
    _id: row.id,
    sessionId: row.session_id,
    role: row.role,
    content: row.content,
    usedKnowledge: Boolean(row.used_knowledge),
    sources: row.sources ?? [],
    model: row.model ?? '',
    lang: row.lang,
    latencyMs: row.latency_ms ?? 0,
    createdAt: row.created_at,
  };
}

export function mapAsset3D(row: any) {
  if (!row) return null;
  return {
    _id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description ?? '',
    category: row.category ?? 'Props',
    tags: row.tags ?? [],
    glbUrl: row.glb_url ?? null,
    glbStorageKey: row.glb_storage_key ?? null,
    glbSize: row.glb_size !== null && row.glb_size !== undefined ? Number(row.glb_size) : null,
    posterUrl: row.poster_url ?? null,
    posterStorageKey: row.poster_storage_key ?? null,
    order: row.order ?? 0,
    published: Boolean(row.published),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapTrack(row: any) {
  if (!row) return null;
  return {
    _id: row.id,
    title: row.title,
    artist: row.artist,
    thumbnailUrl: row.thumbnail_url ?? null,
    thumbnailStorageKey: row.thumbnail_storage_key ?? null,
    audioUrl: row.audio_url ?? null,
    audioStorageKey: row.audio_storage_key ?? null,
    audioSize: row.audio_size !== null && row.audio_size !== undefined ? Number(row.audio_size) : null,
    order: row.order ?? 0,
    published: Boolean(row.published),
    seedKey: row.seed_key ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const CAMEL_TO_SNAKE: Record<string, string> = {
  _id: 'id',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  lastLoginAt: 'last_login_at',
  passwordHash: 'password_hash',
  originalName: 'original_name',
  mimeType: 'mime_type',
  sizeBytes: 'size_bytes',
  storageKey: 'storage_key',
  uploadedBy: 'uploaded_by',
  singletonKey: 'singleton_key',
  fullName: 'full_name',
  bioShort: 'bio_short',
  bioParagraphs: 'bio_paragraphs',
  openForWork: 'open_for_work',
  idEnabled: 'id_enabled',
  availabilityLabel: 'availability_label',
  avatarMediaId: 'avatar_media_id',
  heroImageMediaId: 'hero_image_media_id',
  aboutBackImageMediaId: 'about_back_image_media_id',
  setupImageMediaId: 'setup_image_media_id',
  setupDevices: 'setup_devices',
  cvUrl: 'cv_url',
  cvFileName: 'cv_file_name',
  coverMediaId: 'cover_media_id',
  galleryMediaIds: 'gallery_media_ids',
  shortDescription: 'short_description',
  liveUrl: 'live_url',
  repoUrl: 'repo_url',
  periodLabel: 'period_label',
  startDate: 'start_date',
  endDate: 'end_date',
  isCurrent: 'is_current',
  showInMarquee: 'show_in_marquee',
  routePath: 'route_path',
  thumbnailUrl: 'thumbnail_url',
  slotDurationMin: 'slot_duration_min',
  bufferMin: 'buffer_min',
  maxDaysAhead: 'max_days_ahead',
  weeklyRules: 'weekly_rules',
  blockedDates: 'blocked_dates',
  visitorTimezone: 'visitor_timezone',
  meetingUrl: 'meeting_url',
  adminNote: 'admin_note',
  titleEn: 'title_en',
  titleId: 'title_id',
  contentEn: 'content_en',
  contentId: 'content_id',
  isActive: 'is_active',
  sessionId: 'session_id',
  userAgent: 'user_agent',
  lastMessageAt: 'last_message_at',
  usedKnowledge: 'used_knowledge',
  latencyMs: 'latency_ms',
  glbUrl: 'glb_url',
  glbStorageKey: 'glb_storage_key',
  glbSize: 'glb_size',
  posterUrl: 'poster_url',
  posterStorageKey: 'poster_storage_key',
  thumbnailStorageKey: 'thumbnail_storage_key',
  audioUrl: 'audio_url',
  audioStorageKey: 'audio_storage_key',
  audioSize: 'audio_size',
  seedKey: 'seed_key',
};

export function toSnakeColumn(field: string): string {
  return CAMEL_TO_SNAKE[field] ?? field;
}

export function payloadToSnake(payload: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (value === undefined) continue;
    out[toSnakeColumn(key)] = value;
  }
  return out;
}
