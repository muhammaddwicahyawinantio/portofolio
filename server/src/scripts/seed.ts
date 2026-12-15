import 'dotenv/config';
import bcrypt from 'bcryptjs';
import sharp from 'sharp';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { getSupabaseClient } from '../config/supabase.js';
import { logger } from '../config/logger.js';
import { throwIfDbError } from '../repositories/dbErrors.js';
import { payloadToSnake } from '../repositories/mappers.js';
import { DEFAULT_WEEKLY_RULES } from '../services/booking.service.js';
import { localDiskStorage } from '../services/storage/localDisk.js';
import { seedDummyMusic } from './seedMusic.js';

function buildMonochromeCreativeSvg(index: string, kind: 'game' | '3d', title: string, dark: boolean) {
  const bg = dark ? '#161616' : '#f1f1f1';
  const bg2 = dark ? '#3b3b3b' : '#cdcdcd';
  const ink = dark ? '#f5f5f5' : '#0a0a0a';
  const motif =
    kind === 'game'
      ? `<g fill="${ink}">
          <rect x="96" y="160" width="52" height="52" opacity="0.22"/>
          <rect x="208" y="216" width="52" height="52" opacity="0.35"/>
          <rect x="376" y="160" width="52" height="52" opacity="0.28"/>
          <rect x="432" y="272" width="52" height="52" opacity="0.18"/>
          <rect x="152" y="384" width="52" height="52" opacity="0.3"/>
          <rect x="264" y="440" width="52" height="52" opacity="0.9"/>
          <rect x="96" y="592" width="448" height="24" opacity="0.85"/>
        </g>`
      : `<g fill="${ink}" stroke="${ink}">
          <ellipse cx="320" cy="420" rx="200" ry="76" fill="none" stroke-width="2" opacity="0.22" transform="rotate(-18 320 420)"/>
          <ellipse cx="320" cy="420" rx="260" ry="98" fill="none" stroke-width="2" opacity="0.16" transform="rotate(-18 320 420)"/>
          <polygon points="320,290 432,355 320,420 208,355" opacity="0.92" stroke="none"/>
          <polygon points="432,355 432,485 320,550 320,420" opacity="0.52" stroke="none"/>
          <polygon points="208,355 320,420 320,550 208,485" opacity="0.28" stroke="none"/>
        </g>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="800" viewBox="0 0 640 800">
    <defs>
      <linearGradient id="cg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="640" height="800" fill="url(#cg)"/>
    ${motif}
    <text x="40" y="64" fill="${ink}" opacity="0.72" font-family="monospace" font-size="22">${index} / ${kind.toUpperCase()}</text>
    <text x="40" y="756" fill="${ink}" opacity="0.82" font-family="sans-serif" font-weight="700" font-size="28">${title}</text>
  </svg>`;
}

function buildMonochromeProjectSvg(index: string, code: string, category: string, dark: boolean) {
  const bg = dark ? '#0A0A0A' : '#F4F4F4';
  const surface = dark ? '#141414' : '#FFFFFF';
  const line = dark ? '#262626' : '#E0E0E0';
  const ink = dark ? '#FAFAFA' : '#0A0A0A';
  const muted = '#8A8A8A';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1480" height="1000" viewBox="0 0 1480 1000" fill="none">
    <rect width="1480" height="1000" fill="${bg}"/>
    <line x1="0" y1="140" x2="1480" y2="140" stroke="${line}" stroke-width="2"/>
    <line x1="0" y1="860" x2="1480" y2="860" stroke="${line}" stroke-width="2"/>
    <line x1="160" y1="0" x2="160" y2="1000" stroke="${line}" stroke-width="2"/>
    <line x1="1320" y1="0" x2="1320" y2="1000" stroke="${line}" stroke-width="2"/>
    <rect x="220" y="210" width="1040" height="580" fill="${surface}" stroke="${line}" stroke-width="2"/>
    <line x1="220" y1="290" x2="1260" y2="290" stroke="${line}" stroke-width="2"/>
    <circle cx="268" cy="250" r="7" fill="${ink}"/>
    <circle cx="294" cy="250" r="7" stroke="${muted}" stroke-width="2"/>
    <rect x="280" y="360" width="460" height="38" fill="${ink}"/>
    <rect x="280" y="424" width="320" height="16" fill="${muted}"/>
    <rect x="280" y="492" width="440" height="220" stroke="${ink}" stroke-width="2"/>
    <rect x="760" y="360" width="440" height="352" fill="${bg}" stroke="${line}" stroke-width="2"/>
    <line x1="760" y1="536" x2="1200" y2="536" stroke="${line}" stroke-width="2"/>
    <circle cx="980" cy="448" r="46" stroke="${ink}" stroke-width="2"/>
    <text x="160" y="106" fill="${muted}" font-family="monospace" font-size="22" letter-spacing="4">${index} / ${category.toUpperCase()}</text>
    <text x="1120" y="106" fill="${ink}" font-family="monospace" font-size="22" letter-spacing="3">${code}</text>
  </svg>`;
}

const BCRYPT_ROUNDS = 12;

export async function runSeed() {
  const supabase = getSupabaseClient();
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || '';

  if (adminEmail && adminPassword) {
    const { data: existingAdmin, error: userFindErr } = await supabase
      .from('users')
      .select('id')
      .eq('email', adminEmail)
      .maybeSingle();
    throwIfDbError(userFindErr);

    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash(adminPassword, BCRYPT_ROUNDS);
      const { error: userCreateErr } = await supabase.from('users').insert({
        email: adminEmail,
        password_hash: passwordHash,
        name: 'M. Dwi Cahya Winantio',
        role: 'owner',
      });
      throwIfDbError(userCreateErr);
      logger.info({ email: adminEmail }, 'Seeded admin user');
    }
  } else {
    logger.warn('ADMIN_EMAIL / ADMIN_PASSWORD not set; skipping admin user creation');
  }

  const { error: profErr } = await supabase.from('profiles').upsert(
    payloadToSnake({
      singletonKey: 'default',
      fullName: 'M. Dwi Cahya Winantio',
      headline: 'Full Stack Developer',
      subheadline:
        'Building fast, clean, and expressive web applications — from Banjarmasin to clients anywhere.',
      bioShort:
        'Full-stack developer based in Banjarmasin working across Laravel, React, Node.js, and interactive web interfaces.',
      bioParagraphs: [
        'Full-stack developer based in Banjarmasin, Indonesia, building reliable web applications from backend APIs and database design to responsive, motion-driven interfaces.',
        '[VERIFY] Update your full biography paragraphs anytime from the Admin Dashboard.',
      ],
      location: 'Banjarmasin, ID',
      timezone: 'Asia/Makassar',
      openForWork: true,
      availabilityLabel: 'Available for freelance',
      email: adminEmail || 'hello@dwiscript.my.id',
      socials: [
        { label: 'GitHub', url: 'https://github.com', icon: 'github' },
        { label: 'LinkedIn', url: 'https://linkedin.com', icon: 'linkedin' },
      ],
    }),
    { onConflict: 'singleton_key', ignoreDuplicates: true }
  );
  throwIfDbError(profErr);

  const seedExperiences = [
    {
      role: 'Freelance Full Stack Developer',
      company: 'Independent',
      location: 'Banjarmasin, ID (Remote)',
      periodLabel: '[VERIFY] Present',
      isCurrent: true,
      summary: 'End-to-end web apps, REST APIs, and interactive frontends.',
      description:
        '[VERIFY] Update experience description and timeline years from the Admin Dashboard.',
      stack: ['React', 'Next.js', 'Node.js', 'Laravel', 'Tailwind CSS', 'Three.js'],
      order: 1,
      status: 'published',
    },
    {
      role: 'IT Staff',
      company: 'PT Solusi Intira Sejahtera / KSPPS Intira',
      location: 'Banjarmasin, ID',
      periodLabel: '[VERIFY] Years',
      isCurrent: false,
      summary: 'Managed internal systems, web applications, and IT operations.',
      description:
        '[VERIFY] Update role details and key achievements from the Admin Dashboard.',
      stack: ['Laravel', 'Livewire', 'MySQL', 'Alpine.js'],
      order: 2,
      status: 'published',
    },
  ];

  for (const exp of seedExperiences) {
    const { data: existingExp } = await supabase
      .from('experiences')
      .select('id')
      .eq('company', exp.company)
      .eq('order', exp.order)
      .maybeSingle();
    if (!existingExp) {
      const { error } = await supabase.from('experiences').insert(payloadToSnake(exp));
      throwIfDbError(error);
    }
  }

  const seedEducation = [
    {
      institution: 'UNISKA',
      title: 'S1 Teknik Informatika',
      kind: 'degree',
      periodLabel: '[VERIFY] Years',
      description: 'Bachelor of Informatics Engineering.',
      order: 1,
      status: 'published',
    },
    {
      institution: 'Politeknik Hasnur',
      title: 'HIMATI (Himpunan Mahasiswa Teknik Informatika)',
      kind: 'organization',
      periodLabel: '[VERIFY] Years',
      description: 'Informatics Student Association.',
      order: 2,
      status: 'published',
    },
  ];

  for (const edu of seedEducation) {
    const { data: existingEdu } = await supabase
      .from('education')
      .select('id')
      .eq('institution', edu.institution)
      .eq('order', edu.order)
      .maybeSingle();
    if (!existingEdu) {
      const { error } = await supabase.from('education').insert(payloadToSnake(edu));
      throwIfDbError(error);
    }
  }

  const seedSkills = [
    { name: 'React', group: 'frontend', level: 'core', order: 1, showInMarquee: true },
    { name: 'Next.js', group: 'frontend', level: 'core', order: 2, showInMarquee: true },
    { name: 'Tailwind CSS', group: 'frontend', level: 'core', order: 3, showInMarquee: true },
    { name: 'GSAP', group: 'frontend', level: 'proficient', order: 4, showInMarquee: true },
    { name: 'Three.js', group: 'frontend', level: 'proficient', order: 5, showInMarquee: true },
    { name: 'Alpine.js', group: 'frontend', level: 'proficient', order: 6, showInMarquee: false },
    { name: 'Laravel', group: 'backend', level: 'core', order: 1, showInMarquee: true },
    { name: 'Livewire', group: 'backend', level: 'core', order: 2, showInMarquee: false },
    { name: 'Node.js', group: 'backend', level: 'core', order: 3, showInMarquee: true },
    { name: 'Express', group: 'backend', level: 'core', order: 4, showInMarquee: false },
    { name: 'MySQL', group: 'database', level: 'core', order: 1, showInMarquee: false },
    { name: 'Prisma', group: 'database', level: 'proficient', order: 2, showInMarquee: false },
    { name: 'MongoDB', group: 'database', level: 'core', order: 3, showInMarquee: true },
    { name: 'Git', group: 'tools', level: 'core', order: 1, showInMarquee: false },
    { name: 'Docker', group: 'tools', level: 'proficient', order: 2, showInMarquee: false },
    { name: 'Vite', group: 'tools', level: 'core', order: 3, showInMarquee: false },
  ];

  for (const skill of seedSkills) {
    const { error } = await supabase
      .from('skills')
      .upsert(payloadToSnake(skill), { onConflict: 'name,group', ignoreDuplicates: true });
    throwIfDbError(error);
  }

  const legacyGameSlugs = ['pixel-runner', 'block-stacker', 'dodge', 'vector-dodge'];
  await supabase.from('creative_items').delete().in('slug', legacyGameSlugs);
  for (const oldSlug of legacyGameSlugs) {
    const oldStorageKey = `seed/creative-${oldSlug}.webp`;
    await supabase.from('media').delete().eq('storage_key', oldStorageKey);
    await localDiskStorage.remove(oldStorageKey);
  }

  const seedCreative: Array<{
    title: string;
    slug: string;
    kind: 'game' | '3d';
    summary: string;
    routePath: string;
    thumbnailUrl?: string;
    order: number;
    status: 'published';
    dark: boolean;
  }> = [
    {
      title: 'Sniper Scope',
      slug: 'sniper-scope',
      kind: 'game',
      summary: 'Interactive rifle scope simulation',
      routePath: '/game?play=sniper-scope',
      thumbnailUrl: '/game-thumbs/thumbnail-snipergame.png',
      order: 1,
      status: 'published',
      dark: true,
    },
    {
      title: 'Orbit Field',
      slug: 'orbit-field',
      kind: '3d',
      summary: 'WebGL scene',
      routePath: '/3d',
      order: 2,
      status: 'published',
      dark: false,
    },
    {
      title: 'Studio Run',
      slug: 'studio-run',
      kind: 'game',
      summary: 'WebGL2 interactive runner game',
      routePath: '/game?play=studio-run',
      thumbnailUrl: '/game-thumbs/thumbnail-studio-run.png',
      order: 3,
      status: 'published',
      dark: true,
    },
    {
      title: 'Glass Cube',
      slug: 'glass-cube',
      kind: '3d',
      summary: 'Three.js',
      routePath: '/3d',
      order: 4,
      status: 'published',
      dark: false,
    },
    {
      title: 'The Brave Knight',
      slug: 'the-brave-knight',
      kind: 'game',
      summary: 'WebGL2 boss-fight action game',
      routePath: '/game?play=the-brave-knight',
      thumbnailUrl: '/game-thumbs/thumbnail-the-brave-knight.png',
      order: 5,
      status: 'published',
      dark: true,
    },
    {
      title: 'Light Study',
      slug: 'light-study',
      kind: '3d',
      summary: 'Three.js',
      routePath: '/3d',
      order: 6,
      status: 'published',
      dark: false,
    },
  ];

  for (const item of seedCreative) {
    let coverMediaId: string | null = null;
    if (!item.thumbnailUrl) {
      const storageKey = `seed/creative-${item.slug}.webp`;
      const { data: existingMedia } = await supabase
        .from('media')
        .select('id')
        .eq('storage_key', storageKey)
        .maybeSingle();

      if (existingMedia) {
        coverMediaId = existingMedia.id;
      } else {
        const svg = buildMonochromeCreativeSvg(
          String(item.order).padStart(2, '0'),
          item.kind,
          item.title,
          item.dark
        );
        const webpBuffer = await sharp(Buffer.from(svg)).webp({ quality: 88 }).toBuffer();
        const stored = await localDiskStorage.put({
          buffer: webpBuffer,
          key: storageKey,
          mimeType: 'image/webp',
        });
        const { data: mediaDoc, error: mErr } = await supabase
          .from('media')
          .insert({
            filename: `creative-${item.slug}.webp`,
            original_name: `creative-${item.slug}.webp`,
            mime_type: 'image/webp',
            size_bytes: webpBuffer.length,
            width: 640,
            height: 800,
            url: stored.url,
            storage_key: stored.storageKey,
            provider: localDiskStorage.provider,
            alt: `${item.title} ${item.kind} preview`,
          })
          .select('id')
          .single();
        throwIfDbError(mErr);
        coverMediaId = mediaDoc?.id ?? null;
      }
    }

    const { error: cErr } = await supabase.from('creative_items').upsert(
      payloadToSnake({
        title: item.title,
        slug: item.slug,
        kind: item.kind,
        summary: item.summary,
        routePath: item.routePath,
        thumbnailUrl: item.thumbnailUrl ?? '',
        coverMediaId,
        order: item.order,
        status: item.status,
      }),
      { onConflict: 'slug', ignoreDuplicates: true }
    );
    throwIfDbError(cErr);
  }

  const { error: avErr } = await supabase.from('availability').upsert(
    payloadToSnake({
      singletonKey: 'default',
      timezone: 'Asia/Makassar',
      slotDurationMin: 30,
      bufferMin: 0,
      maxDaysAhead: 30,
      weeklyRules: DEFAULT_WEEKLY_RULES,
      blockedDates: [],
    }),
    { onConflict: 'singleton_key', ignoreDuplicates: true }
  );
  throwIfDbError(avErr);

  const { error: kdErr } = await supabase.from('knowledge_docs').upsert(
    {
      slug: 'how-to-contact-or-book-a-meeting-with-dwi',
      title: 'How to contact or book a meeting with Dwi',
      title_en: 'How to contact or book a meeting with Dwi',
      category: 'availability',
      content:
        'Visitors can send a direct message or book a 30-minute meeting on the /contact page. Dwi is based in Banjarmasin, Indonesia (WITA / Asia/Makassar, UTC+8).',
      content_en:
        'Visitors can send a direct message or book a 30-minute meeting on the /contact page. Dwi is based in Banjarmasin, Indonesia (WITA / Asia/Makassar, UTC+8).',
      tags: ['contact', 'booking', 'wita', 'meeting'],
      is_active: true,
      source: 'seed',
    },
    { onConflict: 'slug', ignoreDuplicates: true }
  );
  throwIfDbError(kdErr);

  const seedProjects = [
    {
      title: 'Karta Ledger Engine',
      slug: 'karta-ledger-engine',
      summary:
        'Double-entry settlement engine and real-time audit console built for deterministic financial workflows.',
      content:
        'Karta Ledger Engine was designed to eliminate race conditions and opaque balance mutations across high-throughput settlement pipelines.\n\nThe backend enforces idempotent journal entries with strict Zod schema validation, atomic database transactions, and deterministic audit trails.\n\nOn the frontend, a Swiss monochrome operations console renders live transaction streams, reconciliation diffs, and keyboard-first keyboard navigation.',
      category: 'web-app',
      tags: ['fintech', 'architecture', 'api'],
      stack: ['React', 'TypeScript', 'Node.js', 'MongoDB'],
      year: 2026,
      role: 'Lead Full-Stack Engineer',
      links: { live: 'https://dwiscript.my.id', repo: 'https://github.com' },
      order: 1,
      featured: true,
      status: 'published',
      darkVisual: true,
      code: 'SYS-01',
    },
    {
      title: 'Monolith Design System',
      slug: 'monolith-design-system',
      summary:
        'Token-driven Swiss editorial UI kit pairing fluid clamp typography with zero-runtime-overhead primitives.',
      content:
        'Monolith Design System unifies typographic hierarchy, spacing rhythm, and accessible interactive states under a strict monochrome palette.\n\nEvery token scales fluidly across mobile, tablet, and desktop breakpoints while honoring prefers-reduced-motion and WCAG AA contrast ratios.\n\nDistributed as a typed React component package with automated Playwright and axe-core regression checks.',
      category: 'landing',
      tags: ['design-system', 'tokens', 'a11y'],
      stack: ['React', 'Tailwind CSS', 'TypeScript', 'Vitest'],
      year: 2026,
      role: 'Design Systems Architect',
      links: { live: 'https://dwiscript.my.id', repo: 'https://github.com' },
      order: 2,
      featured: true,
      status: 'published',
      darkVisual: false,
      code: 'SYS-02',
    },
    {
      title: 'Orbital Spatial Lab',
      slug: 'orbital-spatial-lab',
      summary:
        'Interactive Three.js & WebGL2 geometry showcase with procedural studio reflections and 60fps scroll sync.',
      content:
        'Orbital Spatial Lab explores lightweight real-time 3D rendering inside standard web browsers without blocking initial page paint.\n\nAssets are Draco-compressed and paired with procedural Lightformer studio environments, eliminating external HDRI network bottlenecks.\n\nA strict IntersectionObserver loop suspends rendering whenever the canvas leaves the viewport, preserving battery and frame pacing.',
      category: '3d',
      tags: ['webgl', 'threejs', 'motion'],
      stack: ['Three.js', 'React Three Fiber', 'GSAP', 'WebGL2'],
      year: 2026,
      role: 'Creative Developer',
      links: { live: 'https://dwiscript.my.id', repo: 'https://github.com' },
      order: 3,
      featured: true,
      status: 'published',
      darkVisual: true,
      code: 'SYS-03',
    },
    {
      title: 'Intira Operations Suite',
      slug: 'intira-operations-suite',
      summary:
        'Internal enterprise portal streamlining member records, reporting, and role-based approval workflows.',
      content:
        'Built to replace fragmented spreadsheets with a unified, auditable web platform for daily operations.\n\nFeatures structured role permissions, server-validated multi-step forms, and automated export pipelines.\n\nDesigned around clear tabular typography so staff can scan dense records with minimal visual fatigue.',
      category: 'dashboard',
      tags: ['enterprise', 'dashboard', 'crud'],
      stack: ['Laravel', 'Livewire', 'MySQL', 'Tailwind CSS'],
      year: 2025,
      role: 'Full-Stack Developer',
      links: { live: 'https://dwiscript.my.id', repo: '' },
      order: 4,
      featured: true,
      status: 'published',
      darkVisual: false,
      code: 'SYS-04',
    },
    {
      title: 'Veloce Editorial Commerce',
      slug: 'veloce-editorial-commerce',
      summary:
        'High-contrast product storytelling storefront with instant filtering, WebP media pipeline, and smooth transitions.',
      content:
        'Veloce Editorial Commerce blends magazine-grade layouts with fast client-side navigation and optimistic cart state.\n\nImages pass through an automated Sharp WebP optimization pipeline on upload, delivering crisp detail at minimal byte size.\n\nScroll choreography is powered by Lenis and GSAP ScrollTrigger with automatic cleanup across route changes.',
      category: 'landing',
      tags: ['ecommerce', 'motion', 'webp'],
      stack: ['Next.js', 'TypeScript', 'GSAP', 'Lenis'],
      year: 2025,
      role: 'Frontend & Motion Engineer',
      links: { live: 'https://dwiscript.my.id', repo: 'https://github.com' },
      order: 5,
      featured: true,
      status: 'published',
      darkVisual: true,
      code: 'SYS-05',
    },
    {
      title: 'Pulse SSE Telemetry',
      slug: 'pulse-sse-telemetry',
      summary:
        'Lightweight Server-Sent Events streaming gateway and grounded AI assistant pipeline with rate-limit guards.',
      content:
        'Pulse SSE Telemetry delivers low-latency token streaming over standard HTTP without WebSocket infrastructure overhead.\n\nIncoming prompts pass through retrieval-augmented indexing and strict guardrail filters before reaching the LLM adapter.\n\nAll conversation logs are anonymized and automatically expired via MongoDB TTL indexes.',
      category: 'web-app',
      tags: ['sse', 'streaming', 'ai'],
      stack: ['Node.js', 'Express', 'MongoDB', 'Zod'],
      year: 2025,
      role: 'Backend Engineer',
      links: { live: 'https://dwiscript.my.id', repo: 'https://github.com' },
      order: 6,
      featured: false,
      status: 'published',
      darkVisual: false,
      code: 'SYS-06',
    },
  ];

  for (const item of seedProjects) {
    const { data: existingProject } = await supabase
      .from('projects')
      .select('id')
      .eq('slug', item.slug)
      .maybeSingle();
    if (existingProject) continue;

    const storageKey = `seed/${item.slug}.webp`;
    const { data: existingMedia } = await supabase
      .from('media')
      .select('id')
      .eq('storage_key', storageKey)
      .maybeSingle();

    let mediaId = existingMedia?.id;
    if (!mediaId) {
      const svg = buildMonochromeProjectSvg(
        String(item.order).padStart(2, '0'),
        item.code,
        item.category,
        item.darkVisual
      );
      const webpBuffer = await sharp(Buffer.from(svg)).webp({ quality: 88 }).toBuffer();
      const stored = await localDiskStorage.put({
        buffer: webpBuffer,
        key: storageKey,
        mimeType: 'image/webp',
      });
      const { data: mediaDoc, error: mErr } = await supabase
        .from('media')
        .insert({
          filename: `${item.slug}.webp`,
          original_name: `${item.slug}.webp`,
          mime_type: 'image/webp',
          size_bytes: webpBuffer.length,
          width: 1480,
          height: 1000,
          url: stored.url,
          storage_key: stored.storageKey,
          provider: localDiskStorage.provider,
          alt: `${item.title} preview`,
        })
        .select('id')
        .single();
      throwIfDbError(mErr);
      mediaId = mediaDoc?.id;
    }

    const {
      title,
      slug,
      summary,
      content,
      category,
      tags,
      stack,
      year,
      role,
      links,
      order,
      featured,
      status,
    } = item;
    const { error: pErr } = await supabase.from('projects').insert(
      payloadToSnake({
        title,
        slug,
        summary,
        content,
        category,
        tags,
        stack,
        year,
        role,
        links,
        order,
        featured,
        status,
        coverMediaId: mediaId,
      })
    );
    throwIfDbError(pErr);
  }

  // Idempotent seed for 6 placeholder 3D assets (2 per category)
  const seedAssets3D = [
    {
      title: 'Monolith Automaton',
      slug: 'monolith-automaton',
      description: 'Low-poly articulated humanoid rig with clean monochrome topology.',
      category: 'Characters',
      tags: ['rigged', 'character', 'low-poly'],
      glbUrl: null,
      order: 0,
      published: true,
    },
    {
      title: 'Courier Drone 02',
      slug: 'courier-drone-02',
      description: 'Compact autonomous scout character with twin thruster pods.',
      category: 'Characters',
      tags: ['drone', 'character', 'hard-surface'],
      glbUrl: null,
      order: 1,
      published: true,
    },
    {
      title: 'Tactile Synth Console',
      slug: 'tactile-synth-console',
      description: 'Minimalist hardware synthesizer prop with rotary encoders and OLED readout.',
      category: 'Props',
      tags: ['hardware', 'prop', 'pbr'],
      glbUrl: null,
      order: 2,
      published: true,
    },
    {
      title: 'Brutalist Desk Lamp',
      slug: 'brutalist-desk-lamp',
      description: 'Cantilevered anodized aluminum lamp study for architectural interiors.',
      category: 'Props',
      tags: ['lighting', 'prop', 'industrial'],
      glbUrl: null,
      order: 3,
      published: true,
    },
    {
      title: 'Swiss Grid Atrium',
      slug: 'swiss-grid-atrium',
      description: 'Modular gallery courtyard environment with diffused skylight geometry.',
      category: 'Environments',
      tags: ['architecture', 'environment', 'modular'],
      glbUrl: null,
      order: 4,
      published: true,
    },
    {
      title: 'Orbital Relay Dock',
      slug: 'orbital-relay-dock',
      description: 'Zero-gravity docking bay diorama with structural truss framing.',
      category: 'Environments',
      tags: ['sci-fi', 'environment', 'diorama'],
      glbUrl: null,
      order: 5,
      published: true,
    },
  ];

  for (const asset of seedAssets3D) {
    const { error } = await supabase
      .from('assets_3d')
      .upsert(payloadToSnake(asset), { onConflict: 'slug', ignoreDuplicates: true });
    throwIfDbError(error);
  }

  await supabase
    .from('works')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000');

  await seedDummyMusic();

  logger.info('Database seed complete (idempotent)');
}

if (
  process.argv[1] &&
  (process.argv[1].endsWith('seed.js') || process.argv[1].endsWith('seed.ts'))
) {
  connectDatabase()
    .then(() => runSeed())
    .then(() => disconnectDatabase())
    .then(() => process.exit(0))
    .catch((err) => {
      logger.error({ err }, 'Seed failed');
      process.exit(1);
    });
}
