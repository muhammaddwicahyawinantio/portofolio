import { describe, it, expect, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
import { env } from '../../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../../src/config/db.js';
import { getSupabaseClient } from '../../src/config/supabase.js';
import { setupMockSupabase } from '../helpers/mockSupabase.js';
import { streamGroqChat, GroqClientError } from '../../src/services/groqClient.js';
import { extractClientIp, lookupIpLocation } from '../../src/utils/ipLocation.js';
import { cleanupExpiredChatLogs } from '../../src/services/chatRetention.service.js';

function createSseStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
}

describe('groqClient.streamGroqChat', () => {
  const originalKey = env.GROQ_API_KEY;
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    env.GROQ_API_KEY = 'gsk_test_mock_key';
  });

  afterEach(() => {
    env.GROQ_API_KEY = originalKey;
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('streams delta.content and strips delta.reasoning tokens', async () => {
    const ssePayload = [
      'data: {"choices":[{"delta":{"reasoning":"internal chain of thought"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"Halo "}}]}\n\n',
      'data: {"choices":[{"delta":{"reasoning":"more reasoning","content":"Dwi!"}}]}\n\n',
      'data: [DONE]\n\n',
    ];

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(createSseStream(ssePayload), {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream' },
      })
    ) as unknown as typeof fetch;

    const tokens: string[] = [];
    for await (const token of streamGroqChat({
      messages: [{ role: 'user', content: 'Hi' }],
      lang: 'id',
    })) {
      tokens.push(token);
    }

    expect(tokens.join('')).toBe('Halo Dwi!');
    expect(tokens.join('')).not.toContain('internal chain of thought');
    expect(tokens.join('')).not.toContain('more reasoning');
  });

  it('throws non-retryable GROQ_AUTH_ERROR on 401/403', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: { message: 'Invalid API key' } }), { status: 401 })
    ) as unknown as typeof fetch;

    await expect(async () => {
      for await (const token of streamGroqChat({
        messages: [{ role: 'user', content: 'Hi' }],
        lang: 'en',
      })) {
        void token;
      }
    }).rejects.toMatchObject({
      name: 'GroqClientError',
      code: 'GROQ_AUTH_ERROR',
      retryable: false,
    });
  });

  it('throws retryable GROQ_RATE_LIMIT on 429', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: { message: 'Rate limit exceeded' } }), { status: 429 })
    ) as unknown as typeof fetch;

    let caught: unknown;
    try {
      for await (const token of streamGroqChat({
        messages: [{ role: 'user', content: 'Hi' }],
        lang: 'id',
      })) {
        void token;
      }
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(GroqClientError);
    expect(caught).toMatchObject({
      code: 'GROQ_RATE_LIMIT',
      retryable: true,
    });
  });

  it('throws retryable GROQ_TIMEOUT when request exceeds timeoutMs', async () => {
    globalThis.fetch = vi.fn().mockImplementation(
      (_url: string, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        })
    ) as unknown as typeof fetch;

    await expect(async () => {
      for await (const token of streamGroqChat({
        messages: [{ role: 'user', content: 'Hi' }],
        lang: 'en',
        timeoutMs: 25,
      })) {
        void token;
      }
    }).rejects.toMatchObject({
      name: 'GroqClientError',
      code: 'GROQ_TIMEOUT',
      retryable: true,
    });
  });
});

describe('ipLocation helpers', () => {
  it('extracts first IP from X-Forwarded-For and strips ::ffff: prefix', () => {
    const ip = extractClientIp({
      headers: { 'x-forwarded-for': '::ffff:203.0.113.10, 10.0.0.1' },
      socket: { remoteAddress: '127.0.0.1' } as any,
      ip: '127.0.0.1',
    });
    expect(ip).toBe('203.0.113.10');
  });

  it('falls back to socket.remoteAddress and normalizes ::ffff:', () => {
    const ip = extractClientIp({
      headers: {},
      socket: { remoteAddress: '::ffff:192.168.1.44' } as any,
      ip: '::1',
    });
    expect(ip).toBe('192.168.1.44');
  });

  it('returns Local / Unknown for localhost and private IPs', () => {
    expect(lookupIpLocation('127.0.0.1')).toEqual({
      country: 'Local',
      region: '',
      city: 'Unknown',
    });
    expect(lookupIpLocation('192.168.1.44')).toEqual({
      country: 'Local',
      region: '',
      city: 'Unknown',
    });
    expect(lookupIpLocation('::1')).toEqual({
      country: 'Local',
      region: '',
      city: 'Unknown',
    });
  });
});

describe('chatRetention.cleanupExpiredChatLogs', () => {
  beforeAll(async () => {
    setupMockSupabase();
    await connectDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it('deletes sessions and messages older than retentionDays while keeping recent ones', async () => {
    const now = Date.now();
    const oldDate = new Date(now - 35 * 24 * 60 * 60 * 1000).toISOString();
    const recentDate = new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString();
    const supabase = getSupabaseClient();

    await supabase.from('chat_sessions').insert([
      {
        session_id: 'expired-session',
        ip: '127.0.0.1',
        country: 'Local',
        region: '',
        city: 'Unknown',
        created_at: oldDate,
        last_message_at: oldDate,
      },
      {
        session_id: 'active-session',
        ip: '127.0.0.1',
        country: 'Local',
        region: '',
        city: 'Unknown',
        created_at: recentDate,
        last_message_at: recentDate,
      },
    ]);

    await supabase.from('chat_messages').insert([
      {
        session_id: 'expired-session',
        role: 'user',
        content: 'Old question',
        used_knowledge: false,
        sources: [],
        created_at: oldDate,
      },
      {
        session_id: 'active-session',
        role: 'user',
        content: 'Recent question',
        used_knowledge: true,
        sources: [{ id: 'kb-1', title: 'Stack', category: 'Tech' }],
        created_at: recentDate,
      },
    ]);

    const result = await cleanupExpiredChatLogs(30);
    expect(result.deletedSessions).toBe(1);
    expect(result.deletedMessages).toBe(1);

    const { data: remainingSessions } = await supabase.from('chat_sessions').select('*');
    const { data: remainingMessages } = await supabase.from('chat_messages').select('*');
    expect(remainingSessions).toHaveLength(1);
    expect(remainingSessions![0].session_id).toBe('active-session');
    expect(remainingMessages).toHaveLength(1);
    expect(remainingMessages![0].session_id).toBe('active-session');
  });
});
