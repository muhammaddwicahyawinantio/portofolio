import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { connectDatabase, disconnectDatabase } from '../../src/config/db.js';
import { getSupabaseClient } from '../../src/config/supabase.js';
import { setupMockSupabase } from '../helpers/mockSupabase.js';
import { detectLanguage, buildSystemPrompt } from '../../src/services/chatGuardrails.js';
import {
  resolveKnowledgeLocalized,
  retrieveRelevantKnowledge,
} from '../../src/services/chat.service.js';
import { KNOWLEDGE_SEEDS, runSeedKnowledge } from '../../src/scripts/seedKnowledge.js';

describe('Knowledge Base Bilingual Seeder & Retrieval', () => {
  beforeAll(async () => {
    setupMockSupabase();
    await connectDatabase();
  }, 30_000);

  afterAll(async () => {
    await disconnectDatabase();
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
    const supabase = getSupabaseClient();
    await supabase.from('knowledge_docs').insert({
      title: 'How to contact or book a meeting with Dwi',
      title_en: '',
      title_id: '',
      category: 'availability',
      content: 'Use the /contact page to book a 30-minute WITA meeting.',
      content_en: '',
      content_id: '',
      tags: ['contact', 'booking'],
      source: 'admin',
      is_active: true,
    });

    const first = await runSeedKnowledge();
    expect(first.upserted).toBe(15);
    expect(first.migrated).toBe(1);

    const second = await runSeedKnowledge();
    expect(second.upserted).toBe(15);

    const { count: totalSeed } = await supabase
      .from('knowledge_docs')
      .select('id', { count: 'exact', head: true })
      .eq('source', 'seed');
    expect(totalSeed).toBe(15);

    const { data: adminDoc } = await supabase
      .from('knowledge_docs')
      .select('*')
      .eq('title', 'How to contact or book a meeting with Dwi')
      .maybeSingle();
    expect(adminDoc).not.toBeNull();
    expect(adminDoc.source).toBe('admin');
    expect(adminDoc.title_en).toBe('How to contact or book a meeting with Dwi');
    expect(adminDoc.content_en).toBe('Use the /contact page to book a 30-minute WITA meeting.');
  });

  it('supports cross-language retrieval and falls back when one language is empty', async () => {
    const supabase = getSupabaseClient();
    await supabase.from('knowledge_docs').insert([
      {
        slug: 'en-only-test',
        title: 'Quantum Audit',
        title_en: 'Quantum Audit',
        title_id: '',
        category: 'technical',
        content: 'Deep performance audit for React.',
        content_en: 'Deep performance audit for React.',
        content_id: '',
        keywords: 'audit, performa',
        source: 'admin',
        is_active: true,
      },
      {
        slug: 'id-only-test',
        title: 'Layanan Konsultasi',
        title_en: '',
        title_id: 'Layanan Konsultasi',
        category: 'services',
        content: 'Konsultasi arsitektur gratis.',
        content_en: '',
        content_id: 'Konsultasi arsitektur gratis.',
        keywords: 'consultation, architecture',
        source: 'admin',
        is_active: true,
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
