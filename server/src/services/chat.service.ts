import type { Response } from 'express';
import type { Model } from 'mongoose';
import {
  Profile,
  Project,
  Experience,
  Education,
  Skill,
  KnowledgeDoc,
  ChatLog,
} from '../models/index.js';
import {
  buildSystemPrompt,
  detectLanguage,
  getGuardrailRefusal,
  isPromptInjection,
} from './chatGuardrails.js';
import { streamLlmReply } from './llm/index.js';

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

export async function retrievePortfolioContext(userMessage: string) {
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
    safeTextSearch(
      KnowledgeDoc,
      { isActive: true },
      userMessage,
      { title: 1, category: 1, content: 1 },
      3
    ),
  ]);

  const sources: string[] = [];
  if (profile) sources.push('profile');
  if (skills.length > 0) sources.push('skills');
  projects.forEach((p: any) => sources.push(`project:${p.slug}`));
  experiences.forEach((e: any) => sources.push(`experience:${e.company}`));
  knowledge.forEach((k: any) => sources.push(`knowledge:${k.title}`));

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
  if (knowledge.length > 0) {
    lines.push(`Knowledge Base:\n${knowledge.map((k: any) => `- ${k.title}: ${k.content}`).join('\n')}`);
  }

  return {
    sources,
    contextText: lines.join('\n'),
    contextData: { profile, skills, education, projects, experiences, knowledge },
  };
}

function writeSse(res: Response, event: string, data: unknown) {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

export async function handleChatStream({
  sessionId,
  message,
  history = [],
  res,
  signal,
}: {
  sessionId: string;
  message: string;
  history?: Array<{ role: string; content: string }>;
  res: Response;
  signal?: AbortSignal;
}) {
  const startedAt = Date.now();
  const lang = detectLanguage(message);

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  if (isPromptInjection(message)) {
    const refusal = getGuardrailRefusal(lang);
    writeSse(res, 'meta', { sessionId, sources: [] });
    writeSse(res, 'token', { text: refusal });
    const latencyMs = Date.now() - startedAt;
    writeSse(res, 'done', { latencyMs, flaggedGuardrail: true });
    res.end();

    await ChatLog.create({
      sessionId,
      visitorLang: lang,
      userMessage: message.slice(0, 500),
      assistantReply: refusal.slice(0, 2000),
      retrievedSources: [],
      flaggedGuardrail: true,
      latencyMs,
    }).catch(() => {});
    return;
  }

  const { sources, contextText, contextData } = await retrievePortfolioContext(message);
  writeSse(res, 'meta', { sessionId, sources });

  const systemPrompt = buildSystemPrompt(contextText, lang);
  let fullReply = '';

  try {
    for await (const chunk of streamLlmReply({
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

    await ChatLog.create({
      sessionId,
      visitorLang: lang,
      userMessage: message.slice(0, 500),
      assistantReply: (fullReply || 'No response').slice(0, 2000),
      retrievedSources: sources,
      flaggedGuardrail: false,
      latencyMs,
    }).catch(() => {});
  } catch {
    writeSse(res, 'error', {
      code: 'LLM_UNAVAILABLE',
      message:
        lang === 'id'
          ? 'Asisten sedang sibuk. Silakan hubungi via halaman /contact.'
          : 'Assistant is temporarily unavailable. Please reach out via /contact.',
    });
    res.end();
  }
}
