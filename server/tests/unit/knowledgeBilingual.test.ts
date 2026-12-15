import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDatabase, disconnectDatabase } from '../../src/config/db.js';
import { KnowledgeDoc } from '../../src/models/index.js';
import { detectLanguage, buildSystemPrompt } from '../../src/services/chatGuardrails.js';
import {
  resolveKnowledgeLocalized,
  retrieveRelevantKnowledge,
} from '../../src/services/chat.service.js';
import { KNOWLEDGE_SEEDS, runSeedKnowledge } from '../../src/scripts/seedKnowledge.js';

describe('Knowledge Base Bilingual Seeder & Retrieval', () => {
  let mongod: MongoMemoryServer;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await connectDatabase(mongod.getUri());
  }, 30_000);

  afterAll(async () => {
    await disconnectDatabase();
    await mongod.stop();
  });

  it('contains no forbidden brand (DwiStudio), birth dates, WhatsApp numbers, or testimonials in seeds', () => {
    for (const item of KNOWLEDGE_SEEDS) {
      const combined = [
        item.slug,
        item.keywords,
        item.titleEn,
        item.titleId,
        item.contentEn,
        item.contentId,
      ].join(' ');
      expect(combined).not.toMatch(/dwi\s*-?studio/i);
      expect(combined).not.toMatch(/wa\.me|whatsapp|\+62\d{7,}|08\d{8,}/i);
      expect(combined).not.toMatch(/tanggal lahir|born on|birth\s*date/i);
      expect(combined).not.toMatch(/testimoni|testimonial/i);
    }
  });

  it('detects Indonesian vs English queries and defaults to en when uncertain', () => {
    expect(detectLanguage('Berapa estimasi harga landing page?')).toBe('id');
    expect(detectLanguage('Siapa Dwi dan apa pengalamannya?')).toBe('id');
    expect(detectLanguage('What tech stack does Dwi use?')).toBe('en');
    expect(detectLanguage('How much does an ERP system cost?')).toBe('en');
    expect(detectLanguage('Mosh Madness 2026')).toBe('en');
  });

  it('includes anti-DwiStudio and estimate pricing rules in system prompt', () => {
    const prompt = buildSystemPrompt('Sample context', 'id');
    expect(prompt).toContain('Jawab SELALU dalam bahasa yang dipakai user pada pesan terakhir');
    expect(prompt).toContain("mulai dari / estimasi");
    expect(prompt).toContain("DwiStudio");
  });

  it('runs seeder idempotently without duplicates and preserves admin-created documents', async () => {
    // Legacy admin doc without titleEn/contentEn
    await KnowledgeDoc.create({
      title: 'How to contact or book a meeting with Dwi',
      category: 'availability',
      content: 'Use the /contact page to book a 30-minute WITA meeting.',
      tags: ['contact', 'booking'],
      source: 'admin',
      isActive: true,
    });

    const first = await runSeedKnowledge();
    expect(first.upserted).toBe(15);
    expect(first.migrated).toBe(1);

    const second = await runSeedKnowledge();
    expect(second.upserted).toBe(15);

    const totalSeed = await KnowledgeDoc.countDocuments({ source: 'seed' });
    expect(totalSeed).toBe(15);

    const adminDoc = await KnowledgeDoc.findOne({
      title: 'How to contact or book a meeting with Dwi',
    }).lean() as any;
    expect(adminDoc).not.toBeNull();
    expect(adminDoc.source).toBe('admin');
    expect(adminDoc.titleEn).toBe('How to contact or book a meeting with Dwi');
    expect(adminDoc.contentEn).toBe('Use the /contact page to book a 30-minute WITA meeting.');
  });

  it('supports cross-language retrieval and falls back when one language is empty', async () => {
    // Add EN-only doc and ID-only doc
    await KnowledgeDoc.create([
      {
        slug: 'en-only-test',
        title: 'Quantum Audit',
        titleEn: 'Quantum Audit',
        titleId: '',
        category: 'technical',
        content: 'Deep performance audit for React.',
        contentEn: 'Deep performance audit for React.',
        contentId: '',
        keywords: 'audit, performa',
        source: 'admin',
        isActive: true,
      },
      {
        slug: 'id-only-test',
        title: 'Layanan Konsultasi',
        titleEn: '',
        titleId: 'Layanan Konsultasi',
        category: 'services',
        content: 'Konsultasi arsitektur gratis.',
        contentEn: '',
        contentId: 'Konsultasi arsitektur gratis.',
        keywords: 'consultation, architecture',
        source: 'admin',
        isActive: true,
      },
    ]);

    // Indonesian query finds EN-only doc
    const idHits = await retrieveRelevantKnowledge('Bagaimana audit performa React?', 3);
    expect(idHits.some((d: any) => d.slug === 'en-only-test')).toBe(true);
    const enOnlyDoc = idHits.find((d: any) => d.slug === 'en-only-test');
    expect(resolveKnowledgeLocalized(enOnlyDoc, 'id')).toEqual({
      title: 'Quantum Audit',
      content: 'Deep performance audit for React.',
    });

    // English query finds ID-only doc
    const enHits = await retrieveRelevantKnowledge('What about architecture consultation?', 3);
    expect(enHits.some((d: any) => d.slug === 'id-only-test')).toBe(true);
    const idOnlyDoc = enHits.find((d: any) => d.slug === 'id-only-test');
    expect(resolveKnowledgeLocalized(idOnlyDoc, 'en')).toEqual({
      title: 'Layanan Konsultasi',
      content: 'Konsultasi arsitektur gratis.',
    });
  });
});
