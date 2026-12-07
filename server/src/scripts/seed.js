import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { logger } from '../config/logger.js';
import {
  User,
  Profile,
  Experience,
  Education,
  Skill,
  CreativeItem,
  Availability,
  KnowledgeDoc,
  DEFAULT_WEEKLY_RULES,
} from '../models/index.js';

const BCRYPT_ROUNDS = 12;

export async function runSeed() {
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || '';

  if (adminEmail && adminPassword) {
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash(adminPassword, BCRYPT_ROUNDS);
      await User.create({
        email: adminEmail,
        passwordHash,
        name: 'M. Dwi Cahya Winantio',
        role: 'owner',
      });
      logger.info({ email: adminEmail }, 'Seeded admin user');
    }
  } else {
    logger.warn('ADMIN_EMAIL / ADMIN_PASSWORD not set; skipping admin user creation');
  }

  await Profile.findOneAndUpdate(
    { singletonKey: 'default' },
    {
      $setOnInsert: {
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
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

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
    await Experience.findOneAndUpdate(
      { role: exp.role, company: exp.company },
      { $setOnInsert: exp },
      { upsert: true }
    );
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
    await Education.findOneAndUpdate(
      { institution: edu.institution, title: edu.title },
      { $setOnInsert: edu },
      { upsert: true }
    );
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
    await Skill.findOneAndUpdate(
      { name: skill.name, group: skill.group },
      { $setOnInsert: skill },
      { upsert: true }
    );
  }

  const seedCreative = [
    {
      title: 'Vector Dodge',
      slug: 'vector-dodge',
      kind: 'game',
      summary: '1-bit monochrome canvas mini-game with keyboard and touch controls.',
      routePath: '/creative/game',
      order: 1,
      status: 'published',
    },
    {
      title: 'Sculpt Study',
      slug: 'sculpt-study',
      kind: '3d',
      summary: 'Interactive monochrome 3D WebGL study built with Three.js.',
      routePath: '/creative/3d',
      order: 2,
      status: 'published',
    },
  ];

  for (const item of seedCreative) {
    await CreativeItem.findOneAndUpdate(
      { slug: item.slug },
      { $setOnInsert: item },
      { upsert: true }
    );
  }

  await Availability.findOneAndUpdate(
    { singletonKey: 'default' },
    {
      $setOnInsert: {
        singletonKey: 'default',
        timezone: 'Asia/Makassar',
        slotDurationMin: 30,
        bufferMin: 0,
        maxDaysAhead: 30,
        weeklyRules: DEFAULT_WEEKLY_RULES,
        blockedDates: [],
      },
    },
    { upsert: true }
  );

  await KnowledgeDoc.findOneAndUpdate(
    { title: 'How to contact or book a meeting with Dwi' },
    {
      $setOnInsert: {
        title: 'How to contact or book a meeting with Dwi',
        category: 'availability',
        content:
          'Visitors can send a direct message or book a 30-minute meeting on the /contact page. Dwi is based in Banjarmasin, Indonesia (WITA / Asia/Makassar, UTC+8).',
        tags: ['contact', 'booking', 'wita', 'meeting'],
        isActive: true,
      },
    },
    { upsert: true }
  );

  logger.info('Database seed complete (idempotent)');
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  connectDatabase()
    .then(() => runSeed())
    .then(() => disconnectDatabase())
    .then(() => process.exit(0))
    .catch((err) => {
      logger.error({ err }, 'Seed failed');
      process.exit(1);
    });
}
