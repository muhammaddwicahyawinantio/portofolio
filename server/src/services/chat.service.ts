import type { Response } from 'express';
import { env } from '../config/env.js';
import { getSupabaseClient } from '../config/supabase.js';
import { throwIfDbError } from '../repositories/dbErrors.js';
import {
  mapEducation,
  mapExperience,
  mapKnowledgeDoc,
  mapProfile,
  mapProject,
  mapSkill,
} from '../repositories/mappers.js';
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
  const supabase = getSupabaseClient();
  const { data: rows, error } = await supabase
    .from('knowledge_docs')
    .select('id, slug, title, title_en, title_id, category, content, content_en, content_id, keywords, tags')
    .eq('is_active', true);
  throwIfDbError(error);

  const activeDocs = (rows || []).map(mapKnowledgeDoc);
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

function rankByKeywords<T extends Record<string, any>>(items: T[], query: string, limit = 3): T[] {
  const keywords = extractKeywords(query);
  if (keywords.length === 0 || items.length <= limit) return items.slice(0, limit);

  const scored = items
    .map((item) => {
      const hay = JSON.stringify(item).toLowerCase();
      let score = 0;
      for (const kw of keywords) {
        if (hay.includes(kw)) score += 1;
      }
      return { item, score };
    })
    .sort((a, b) => b.score - a.score);

  const hits = scored.filter((s) => s.score > 0).slice(0, limit).map((s) => s.item);
  return hits.length > 0 ? hits : items.slice(0, limit);
}

export async function retrievePortfolioContext(userMessage: string, lang: 'id' | 'en' = 'en') {
  const supabase = getSupabaseClient();
  const [profileRes, skillsRes, educationRes, projectsRes, experiencesRes, knowledge] =
    await Promise.all([
      supabase.from('profiles').select('*').eq('singleton_key', 'default').maybeSingle(),
      supabase
        .from('skills')
        .select('*')
        .order('group', { ascending: true })
        .order('order', { ascending: true }),
      supabase.from('education').select('*').eq('status', 'published').order('order', { ascending: true }),
      supabase
        .from('projects')
        .select('id, title, slug, summary, stack, year, role, order, status')
        .eq('status', 'published')
        .order('order', { ascending: true }),
      supabase
        .from('experiences')
        .select('id, role, company, period_label, summary, stack, order, status')
        .eq('status', 'published')
        .order('order', { ascending: true }),
      retrieveRelevantKnowledge(userMessage, 3),
    ]);

  throwIfDbError(profileRes.error);
  throwIfDbError(skillsRes.error);
  throwIfDbError(educationRes.error);
  throwIfDbError(projectsRes.error);
  throwIfDbError(experiencesRes.error);

  const profile = mapProfile(profileRes.data);
  const skills = (skillsRes.data || []).map(mapSkill).filter(Boolean) as any[];
  const education = (educationRes.data || []).map(mapEducation).filter(Boolean) as any[];
  const projects = rankByKeywords(
    (projectsRes.data || []).map((r) => mapProject(r)).filter(Boolean) as any[],
    userMessage,
    3
  );
  const experiences = rankByKeywords(
    (experiencesRes.data || []).map(mapExperience).filter(Boolean) as any[],
    userMessage,
    3
  );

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
    const supabase = getSupabaseClient();
    const loc = lookupIpLocation(ip);
    const now = new Date();
    const nowIso = now.toISOString();

    await supabase.from('chat_sessions').upsert(
      {
        session_id: sessionId,
        ip,
        country: loc.country,
        region: loc.region,
        city: loc.city,
        user_agent: userAgent.slice(0, 400),
        lang,
        last_message_at: nowIso,
      },
      { onConflict: 'session_id' }
    );

    const userAtIso = new Date(now.getTime() - Math.min(latencyMs, 5000)).toISOString();
    await supabase.from('chat_messages').insert([
      {
        session_id: sessionId,
        role: 'user',
        content: userMessage.slice(0, 2000),
        used_knowledge: false,
        sources: [],
        model: '',
        lang,
        latency_ms: 0,
        created_at: userAtIso,
      },
      {
        session_id: sessionId,
        role: 'assistant',
        content: (assistantReply || 'No response').slice(0, 4000),
        used_knowledge: usedKnowledge,
        sources,
        model,
        lang,
        latency_ms: latencyMs,
        created_at: nowIso,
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
