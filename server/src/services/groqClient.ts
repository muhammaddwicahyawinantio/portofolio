import { env } from '../config/env.js';

export interface GroqChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export class GroqClientError extends Error {
  code: string;
  retryable: boolean;

  constructor(message: string, code: string, retryable = false) {
    super(message);
    this.name = 'GroqClientError';
    this.code = code;
    this.retryable = retryable;
  }
}

const DEFAULT_TIMEOUT_MS = 30_000;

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

export function buildGroundedFallbackReply({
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
    return knowledge[0].resolvedContent || knowledge[0].contentEn || knowledge[0].content;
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

export async function* streamGroqChat({
  messages,
  lang,
  signal,
  temperature = 0.25,
  maxTokens = 700,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: {
  messages: GroqChatMessage[];
  lang: 'id' | 'en';
  signal?: AbortSignal;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}): AsyncGenerator<string, void, unknown> {
  const apiKey = env.GROQ_API_KEY.trim();
  if (!apiKey) {
    throw new GroqClientError(
      lang === 'id'
        ? 'Layanan asisten AI belum dikonfigurasi. Silakan hubungi via /contact.'
        : 'AI assistant is not configured yet. Please reach out via /contact.',
      'GROQ_NOT_CONFIGURED',
      false
    );
  }

  const baseUrl = env.GROQ_BASE_URL.replace(/\/+$/, '');
  const endpoint = `${baseUrl}/chat/completions`;

  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort('GROQ_TIMEOUT'), timeoutMs);
  const onExternalAbort = () => timeoutController.abort('CLIENT_ABORT');
  signal?.addEventListener('abort', onExternalAbort, { once: true });

  let res: globalThis.Response;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: env.GROQ_MODEL,
        messages,
        stream: true,
        temperature,
        max_tokens: maxTokens,
      }),
      signal: timeoutController.signal,
    });
  } catch (err) {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);

    if (timeoutController.signal.reason === 'CLIENT_ABORT') {
      throw err;
    }
    if (timeoutController.signal.reason === 'GROQ_TIMEOUT') {
      throw new GroqClientError(
        lang === 'id'
          ? 'Permintaan ke asisten melebihi batas waktu. Silakan coba lagi.'
          : 'The assistant request timed out. Please try again.',
        'GROQ_TIMEOUT',
        true
      );
    }
    throw new GroqClientError(
      lang === 'id'
        ? 'Gagal terhubung ke layanan AI. Silakan coba lagi sebentar.'
        : 'Unable to reach AI service right now. Please try again shortly.',
      'GROQ_NETWORK_ERROR',
      true
    );
  }

  if (!res.ok || !res.body) {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);

    if (res.status === 401 || res.status === 403) {
      throw new GroqClientError(
        lang === 'id'
          ? 'Layanan AI sedang tidak tersedia (autentikasi server). Silakan hubungi via /contact.'
          : 'AI service is currently unavailable. Please reach out via /contact.',
        'GROQ_AUTH_ERROR',
        false
      );
    }
    if (res.status === 429) {
      throw new GroqClientError(
        lang === 'id'
          ? 'Asisten sedang menerima banyak pertanyaan. Tunggu beberapa detik lalu coba lagi.'
          : 'Assistant is receiving high traffic right now. Please wait a moment and try again.',
        'GROQ_RATE_LIMIT',
        true
      );
    }
    throw new GroqClientError(
      lang === 'id'
        ? 'Asisten sedang sibuk. Silakan coba lagi atau hubungi lewat /contact.'
        : 'Assistant is temporarily unavailable. Please try again or visit /contact.',
      'GROQ_UPSTREAM_ERROR',
      true
    );
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const jsonStr = line.slice(5).trim();
        if (!jsonStr || jsonStr === '[DONE]') continue;
        try {
          const parsed = JSON.parse(jsonStr) as {
            choices?: Array<{ delta?: { content?: string | null; reasoning?: string | null } }>;
          };
          // Strictly forward delta.content only; discard delta.reasoning from gpt-oss models.
          const content = parsed?.choices?.[0]?.delta?.content;
          if (typeof content === 'string' && content.length > 0) {
            yield content;
          }
        } catch {
          // Ignore partial SSE JSON chunks
        }
      }
    }
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}

export async function* streamAssistantReply({
  systemPrompt,
  history = [],
  userMessage,
  contextData,
  lang,
  signal,
}: {
  systemPrompt: string;
  history?: Array<{ role: string; content: string }>;
  userMessage: string;
  contextData: any;
  lang: 'id' | 'en';
  signal?: AbortSignal;
}) {
  if (!env.GROQ_API_KEY.trim() || env.NODE_ENV === 'test') {
    const fallback = buildGroundedFallbackReply({ userMessage, contextData, lang });
    yield* streamTextChunks(fallback);
    return;
  }

  const messages: GroqChatMessage[] = [
    { role: 'system', content: systemPrompt },
    ...history.map((m) => ({
      role: (m.role === 'assistant' ? 'assistant' : 'user') as 'user' | 'assistant',
      content: m.content,
    })),
    { role: 'user', content: userMessage },
  ];

  yield* streamGroqChat({ messages, lang, signal });
}
