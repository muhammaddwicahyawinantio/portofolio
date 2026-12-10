import { env } from '../../config/env.js';

interface ChatHistoryItem {
  role: string;
  content: string;
}

interface LlmStreamArgs {
  systemPrompt: string;
  history?: ChatHistoryItem[];
  userMessage: string;
  signal?: AbortSignal;
}

async function* streamTextChunks(text: string) {
  const words = text.split(/(\s+)/);
  let buffer = '';
  for (const part of words) {
    buffer += part;
    if (buffer.length >= 16) {
      yield buffer;
      buffer = '';
    }
  }
  if (buffer) yield buffer;
}

/**
 * Grounded deterministic fallback when LLM_API_KEY is not configured.
 * Strictly answers only from retrieved MongoDB context (zero hallucination).
 */
function buildGroundedFallbackReply({
  userMessage,
  contextData,
  lang,
}: {
  userMessage: string;
  contextData: {
    profile: any;
    skills: any[];
    projects: any[];
    experiences: any[];
    knowledge: any[];
  };
  lang: 'id' | 'en';
}) {
  const q = userMessage.toLowerCase();
  const isId = lang === 'id';
  const { profile, skills, projects, experiences, knowledge } = contextData;

  if (/(price|pricing|rate|cost|budget|harga|tarif|biaya)/i.test(q)) {
    return isId
      ? 'Informasi tarif atau estimasi biaya bergantung pada ruang lingkup proyek dan tidak tercantum di sini. Silakan kirim detail proyek atau jadwalkan meeting 30 menit di /contact.'
      : 'Project rates depend on scope and timeline and are not listed here. Please share your brief or book a 30-minute call on /contact.';
  }

  if (/(stack|skill|tech|teknologi|bahasa|framework|tool)/i.test(q)) {
    const names = skills.map((s) => s.name);
    if (names.length > 0) {
      return isId
        ? `Tech stack utama Dwi meliputi: ${names.join(', ')}. Kamu bisa melihat detail lengkapnya di halaman /about.`
        : `Dwi's core tech stack includes: ${names.join(', ')}. You can explore the full grouped list on /about.`;
    }
  }

  if (/(project|work|portfolio|karya|proyek|aplikasi)/i.test(q)) {
    if (projects.length > 0) {
      const list = projects.map((p) => `${p.title} (${p.year})`).join(', ');
      return isId
        ? `Beberapa proyek yang dipublikasikan: ${list}. Lihat case study lengkapnya di halaman /works.`
        : `Published projects include: ${list}. Explore the full case studies on /works.`;
    }
    return isId
      ? 'Daftar proyek terbaru tersedia di halaman /works. Jika ingin berdiskusi tentang studi kasus tertentu, silakan hubungi Dwi di /contact.'
      : 'The latest published projects are listed on /works. Feel free to reach out on /contact to discuss specific case studies.';
  }

  if (/(experience|career|work history|pengalaman|kerja|kantor)/i.test(q)) {
    if (experiences.length > 0) {
      const list = experiences.map((e) => `${e.role} — ${e.company}`).join('; ');
      return isId
        ? `Ringkasan pengalaman Dwi: ${list}. Detail timeline lengkap tersedia di halaman /about.`
        : `Dwi's experience includes: ${list}. See the full career timeline on /about.`;
    }
  }

  if (/(book|meeting|call|contact|available|availability|jadwal|hubungi|tersedia|freelance)/i.test(q)) {
    const status = profile?.availabilityLabel || 'Available for freelance';
    return isId
      ? `Status saat ini: ${status}. Dwi berbasis di ${profile?.location || 'Banjarmasin, ID'} (WITA / UTC+8). Kamu bisa langsung booking slot meeting 30 menit atau kirim pesan di /contact.`
      : `Current status: ${status}. Dwi is based in ${profile?.location || 'Banjarmasin, ID'} (WITA / UTC+8). You can book a 30-minute meeting or send a message directly on /contact.`;
  }

  if (knowledge.length > 0) {
    return knowledge[0].content;
  }

  if (/(who|about|siapa|tentang|profil|dwi)/i.test(q) && profile) {
    return isId
      ? `${profile.fullName} adalah ${profile.headline} berbasis di ${profile.location}. ${profile.bioShort || ''} Lihat profil lengkap di /about atau hubungi lewat /contact.`
      : `${profile.fullName} is a ${profile.headline} based in ${profile.location}. ${profile.bioShort || ''} View the full profile on /about or reach out via /contact.`;
  }

  return isId
    ? 'Saya belum memiliki informasi spesifik tentang itu di basis data portfolio Dwi. Silakan hubungi langsung atau jadwalkan panggilan 30 menit di /contact.'
    : 'I do not have specific information on that in Dwi’s portfolio database. Please send a message or book a 30-minute call on /contact.';
}

async function* streamFromGemini({ systemPrompt, history = [], userMessage, signal }: LlmStreamArgs) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.LLM_MODEL
  )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(env.LLM_API_KEY)}`;

  const contents = [
    ...history.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    { role: 'user', parts: [{ text: userMessage }] },
  ];

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: { temperature: 0.2, maxOutputTokens: 450 },
    }),
    signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`Gemini API responded with ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      const jsonStr = line.slice(5).trim();
      if (!jsonStr || jsonStr === '[DONE]') continue;
      try {
        const parsed = JSON.parse(jsonStr);
        const text = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) yield text;
      } catch {
        // ignore partial SSE JSON
      }
    }
  }
}

async function* streamFromOpenAICompatible({
  systemPrompt,
  history = [],
  userMessage,
  signal,
}: LlmStreamArgs) {
  const baseUrl =
    env.LLM_PROVIDER === 'openrouter'
      ? 'https://openrouter.ai/api/v1/chat/completions'
      : 'https://api.openai.com/v1/chat/completions';

  const res = await fetch(baseUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.LLM_API_KEY}`,
    },
    body: JSON.stringify({
      model: env.LLM_MODEL,
      stream: true,
      temperature: 0.2,
      max_tokens: 450,
      messages: [
        { role: 'system', content: systemPrompt },
        ...history,
        { role: 'user', content: userMessage },
      ],
    }),
    signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`LLM API responded with ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      const jsonStr = line.slice(5).trim();
      if (!jsonStr || jsonStr === '[DONE]') continue;
      try {
        const parsed = JSON.parse(jsonStr);
        const text = parsed?.choices?.[0]?.delta?.content;
        if (text) yield text;
      } catch {
        // ignore partial SSE JSON
      }
    }
  }
}

export async function* streamLlmReply({
  systemPrompt,
  history = [],
  userMessage,
  contextData,
  lang,
  signal,
}: {
  systemPrompt: string;
  history?: ChatHistoryItem[];
  userMessage: string;
  contextData: any;
  lang: 'id' | 'en';
  signal?: AbortSignal;
}) {
  if (!env.LLM_API_KEY || env.NODE_ENV === 'test') {
    const fallback = buildGroundedFallbackReply({ userMessage, contextData, lang });
    yield* streamTextChunks(fallback);
    return;
  }

  if (env.LLM_PROVIDER === 'gemini') {
    yield* streamFromGemini({ systemPrompt, history, userMessage, signal });
    return;
  }

  yield* streamFromOpenAICompatible({ systemPrompt, history, userMessage, signal });
}
