import type { Response } from 'express';
import type { Model } from 'mongoose';
import { env } from '../config/env.js';
import {
  Profile,
  Project,
  Experience,
  Education,
  Skill,
  KnowledgeDoc,
  ChatSession,
  ChatMessage,
} from '../models/index.js';
import {
  buildSystemPrompt,
  detectLanguage,
  getGuardrailRefusal,
  isPromptInjection,
} from './chatGuardrails.js';
import { GroqClientError, streamAssistantReply } from './groqClient.js';
import { lookupIpLocation } from '../utils/ipLocation.js';

export interface KnowledgeSourceRef {
  id: string;
  title: string;
  category: string;
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'are', 'with', 'that', 'this', 'what', 'how', 'can', 'you', 'your',
  'yang', 'dan', 'untuk', 'dengan', 'dari', 'apa', 'bisa', 'atau', 'ada', 'ini', 'itu', 'saya', 'kamu',
]);

function extractKeywords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

export function resolveKnowledgeLocalized(
  doc: any,
  lang: 'id' | 'en'
): { title: string; content: string } {
  const titleEn = String(doc?.titleEn || doc?.title || '').trim();
  const titleId = String(doc?.titleId || '').trim();
  const contentEn = String(doc?.contentEn || doc?.content || '').trim();
  const contentId = String(doc?.contentId || '').trim();

  if (lang === 'id') {
    return {
      title: titleId || titleEn,
      content: contentId || contentEn,
    };
  }
  return {
    title: titleEn || titleId,
    content: contentEn || contentId,
  };
}

export async function retrieveRelevantKnowledge(query: string, limit = 3): Promise<Array<any>> {
  const activeDocs = await KnowledgeDoc.find({ isActive: true })
    .select({
      slug: 1,
      title: 1,
      titleEn: 1,
      titleId: 1,
      category: 1,
      content: 1,
      contentEn: 1,
      contentId: 1,
      keywords: 1,
      tags: 1,
    })
    .lean();

  if (activeDocs.length === 0) return [];

  const keywords = extractKeywords(query);
  if (keywords.length === 0) return [];

  const scored = activeDocs
    .map((doc: any) => {
      const titleCorpus = `${doc.titleEn || ''} ${doc.titleId || ''} ${doc.title || ''}`.toLowerCase();
      const category = String(doc.category || '').toLowerCase();
      const kwString = String(doc.keywords || '').toLowerCase();
      const tags = Array.isArray(doc.tags) ? doc.tags.map((t: string) => t.toLowerCase()) : [];
      const contentCorpus = `${doc.contentEn || ''} ${doc.contentId || ''} ${doc.content || ''}`.toLowerCase();

      let score = 0;
      for (const kw of keywords) {
        if (titleCorpus.includes(kw)) score += 4;
        if (category.includes(kw)) score += 3;
        if (kwString.includes(kw) || tags.some((t: string) => t.includes(kw))) score += 3;
        if (contentCorpus.includes(kw)) score += 1;
      }

      return { doc, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return scored.map((entry) => entry.doc);
}

async function safeTextSearch(
  model: Model<any>,
  baseFilter: Record<string, unknown>,
  query: string,
  projection: Record<string, 1>,
  limit = 3
): Promise<any[]> {
  try {
    const hits = await model
      .find(
        { ...baseFilter, $text: { $search: query } },
        { score: { $meta: 'textScore' }, ...projection }
      )
      .sort({ score: { $meta: 'textScore' } })
      .limit(limit)
      .lean();
    if (hits.length > 0) return hits;
  } catch {
    // Fallback if text index not ready
  }
  return model.find(baseFilter).select(projection).limit(limit).lean();
}

export async function retrievePortfolioContext(userMessage: string, lang: 'id' | 'en' = 'en') {
  const [profile, skills, education, projects, experiences, knowledge] = await Promise.all([
    Profile.findOne({ singletonKey: 'default' }).lean(),
    Skill.find().sort({ group: 1, order: 1 }).lean(),
    Education.find({ status: 'published' }).sort({ order: 1 }).lean(),
    safeTextSearch(
      Project,
      { status: 'published' },
      userMessage,
      { title: 1, slug: 1, summary: 1, stack: 1, year: 1, role: 1 },
      3
    ),
    safeTextSearch(
      Experience,
      { status: 'published' },
      userMessage,
      { role: 1, company: 1, periodLabel: 1, summary: 1, stack: 1 },
      3
    ),
    retrieveRelevantKnowledge(userMessage, 3),
  ]);

  const localizedKnowledge = knowledge.map((k: any) => {
    const resolved = resolveKnowledgeLocalized(k, lang);
    return {
      ...k,
      resolvedTitle: resolved.title,
      resolvedContent: resolved.content,
    };
  });

  const knowledgeSources: KnowledgeSourceRef[] = localizedKnowledge.map((k: any) => ({
    id: String(k._id),
    title: k.resolvedTitle,
    category: String(k.category),
  }));
  const usedKnowledge = knowledgeSources.length > 0;

  const lines: string[] = [];
  if (profile) {
    lines.push(
      `Profile: ${profile.fullName} — ${profile.headline}. Location: ${profile.location} (${profile.timezone}). Status: ${profile.availabilityLabel}. Bio: ${profile.bioShort || ''}`
    );
  }
  if (skills.length > 0) {
    lines.push(`Skills: ${skills.map((s) => `${s.name} (${s.group})`).join(', ')}`);
  }
  if (education.length > 0) {
    lines.push(
      `Education: ${education.map((e: any) => `${e.title} at ${e.institution} (${e.periodLabel})`).join('; ')}`
    );
  }
  if (experiences.length > 0) {
    lines.push(
      `Experience: ${experiences
        .map((e: any) => `${e.role} at ${e.company} (${e.periodLabel}): ${e.summary}`)
        .join('; ')}`
    );
  }
  if (projects.length > 0) {
    lines.push(
      `Projects: ${projects
        .map((p: any) => `${p.title} (${p.year}, /works/${p.slug}): ${p.summary} [${(p.stack || []).join(', ')}]`)
        .join('; ')}`
    );
  }
  if (localizedKnowledge.length > 0) {
    lines.push(
      `Knowledge Base:\n${localizedKnowledge
        .map((k: any) => `- [${k.category}] ${k.resolvedTitle}: ${k.resolvedContent}`)
        .join('\n')}`
    );
  }

  return {
    usedKnowledge,
    sources: knowledgeSources,
    contextText: lines.join('\n'),
    contextData: { profile, skills, education, projects, experiences, knowledge: localizedKnowledge },
  };
}

function writeSse(res: Response, event: string, data: unknown) {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

async function persistConversation({
  sessionId,
  ip,
  userAgent,
  userMessage,
  assistantReply,
  usedKnowledge,
  sources,
  model,
  lang,
  latencyMs,
}: {
  sessionId: string;
  ip: string;
  userAgent: string;
  userMessage: string;
  assistantReply: string;
  usedKnowledge: boolean;
  sources: KnowledgeSourceRef[];
  model: string;
  lang: 'en' | 'id';
  latencyMs: number;
}) {
  try {
    const loc = lookupIpLocation(ip);
    const now = new Date();
    await ChatSession.findOneAndUpdate(
      { sessionId },
      {
        $set: {
          ip,
          country: loc.country,
          region: loc.region,
          city: loc.city,
          userAgent: userAgent.slice(0, 400),
          lang,
          lastMessageAt: now,
        },
        $setOnInsert: {
          sessionId,
          createdAt: now,
        },
      },
      { upsert: true }
    );

    const userAt = new Date(now.getTime() - Math.min(latencyMs, 5000));
    await ChatMessage.insertMany([
      {
        sessionId,
        role: 'user',
        content: userMessage.slice(0, 2000),
        usedKnowledge: false,
        sources: [],
        model: '',
        lang,
        latencyMs: 0,
        createdAt: userAt,
      },
      {
        sessionId,
        role: 'assistant',
        content: (assistantReply || 'No response').slice(0, 4000),
        usedKnowledge,
        sources,
        model,
        lang,
        latencyMs,
        createdAt: now,
      },
    ]);
  } catch {
    // Logging failure must never break the chat response
  }
}

export async function handleChatStream({
  sessionId,
  message,
  history = [],
  lang: _requestedLang,
  ip = 'unknown',
  userAgent = '',
  res,
  signal,
}: {
  sessionId: string;
  message: string;
  history?: Array<{ role: string; content: string }>;
  lang?: 'en' | 'id';
  ip?: string;
  userAgent?: string;
  res: Response;
  signal?: AbortSignal;
}) {
  const startedAt = Date.now();
  const lang = detectLanguage(message);
  const modelName = env.GROQ_API_KEY.trim() && env.NODE_ENV !== 'test' ? env.GROQ_MODEL : 'grounded-fallback';

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  if (isPromptInjection(message)) {
    const refusal = getGuardrailRefusal(lang);
    writeSse(res, 'meta', { sessionId, usedKnowledge: false, sources: [] });
    writeSse(res, 'token', { text: refusal });
    const latencyMs = Date.now() - startedAt;
    await persistConversation({
      sessionId,
      ip,
      userAgent,
      userMessage: message,
      assistantReply: refusal,
      usedKnowledge: false,
      sources: [],
      model: 'guardrail',
      lang,
      latencyMs,
    });
    writeSse(res, 'done', { latencyMs, flaggedGuardrail: true });
    res.end();
    return;
  }

  const { usedKnowledge, sources, contextText, contextData } = await retrievePortfolioContext(message, lang);
  writeSse(res, 'meta', { sessionId, usedKnowledge, sources });

  const systemPrompt = buildSystemPrompt(contextText, lang);
  let fullReply = '';

  try {
    for await (const chunk of streamAssistantReply({
      systemPrompt,
      history,
      userMessage: message,
      contextData,
      lang,
      signal,
    })) {
      fullReply += chunk;
      writeSse(res, 'token', { text: chunk });
    }

    const latencyMs = Date.now() - startedAt;
    writeSse(res, 'done', { latencyMs, flaggedGuardrail: false });
    res.end();

    await persistConversation({
      sessionId,
      ip,
      userAgent,
      userMessage: message,
      assistantReply: fullReply,
      usedKnowledge,
      sources,
      model: modelName,
      lang,
      latencyMs,
    });
  } catch (err) {
    const isClientAbort =
      signal?.aborted || (err instanceof Error && err.name === 'AbortError');
    if (isClientAbort) {
      res.end();
      return;
    }

    const clientErr =
      err instanceof GroqClientError
        ? { code: err.code, message: err.message, retryable: err.retryable }
        : {
            code: 'LLM_UNAVAILABLE',
            message:
              lang === 'id'
                ? 'Asisten sedang sibuk. Silakan hubungi via halaman /contact.'
                : 'Assistant is temporarily unavailable. Please reach out via /contact.',
            retryable: true,
          };

    writeSse(res, 'error', clientErr);
    res.end();
  }
}
