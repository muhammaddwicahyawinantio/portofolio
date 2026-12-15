import { env } from '../config/env.js';
import { getSupabaseClient } from '../config/supabase.js';
import { AppError } from '../utils/AppError.js';
import { parsePagination } from '../utils/pagination.js';
import { throwIfDbError } from '../repositories/dbErrors.js';
import { mapChatMessage, mapChatSession } from '../repositories/mappers.js';

export async function listChatSessions(query: {
  page?: unknown;
  limit?: unknown;
  q?: unknown;
  country?: unknown;
  usedKnowledge?: unknown;
  date?: unknown;
}) {
  const supabase = getSupabaseClient();
  const { page, limit, skip } = parsePagination({
    page: query.page as string | number | undefined,
    limit: (query.limit as string | number | undefined) || 15,
  });

  let matchedSessionIdsByMsg: string[] | null = null;
  if (query.usedKnowledge === 'true' || query.usedKnowledge === 'false') {
    const flag = query.usedKnowledge === 'true';
    const { data: rows, error } = await supabase
      .from('chat_messages')
      .select('session_id')
      .eq('role', 'assistant')
      .eq('used_knowledge', flag);
    throwIfDbError(error);
    matchedSessionIdsByMsg = [...new Set((rows || []).map((r) => r.session_id as string))];
  }

  if (typeof query.q === 'string' && query.q.trim()) {
    const term = query.q.trim().replace(/[%_,]/g, '');
    const [msgRes, sessRes] = await Promise.all([
      supabase.from('chat_messages').select('session_id').ilike('content', `%${term}%`),
      supabase
        .from('chat_sessions')
        .select('session_id')
        .or(`ip.ilike.%${term}%,city.ilike.%${term}%,country.ilike.%${term}%,region.ilike.%${term}%`),
    ]);
    throwIfDbError(msgRes.error);
    throwIfDbError(sessRes.error);

    const unionSet = new Set<string>([
      ...(msgRes.data || []).map((r) => r.session_id as string),
      ...(sessRes.data || []).map((r) => r.session_id as string),
    ]);

    if (matchedSessionIdsByMsg !== null) {
      const allowed = new Set(matchedSessionIdsByMsg);
      matchedSessionIdsByMsg = [...unionSet].filter((id) => allowed.has(id));
    } else {
      matchedSessionIdsByMsg = [...unionSet];
    }
  }

  let req = supabase
    .from('chat_sessions')
    .select('*', { count: 'exact' })
    .order('last_message_at', { ascending: false });

  if (typeof query.country === 'string' && query.country.trim() && query.country !== 'all') {
    req = req.eq('country', query.country.trim());
  }

  if (typeof query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(query.date)) {
    req = req
      .gte('last_message_at', `${query.date}T00:00:00.000Z`)
      .lte('last_message_at', `${query.date}T23:59:59.999Z`);
  }

  if (matchedSessionIdsByMsg !== null) {
    if (matchedSessionIdsByMsg.length === 0) {
      const { data: countriesData } = await supabase.rpc('get_chat_session_countries');
      return {
        data: [],
        meta: {
          page,
          limit,
          total: 0,
          totalPages: 1,
          retentionDays: env.CHAT_LOG_RETENTION_DAYS,
          countries: (countriesData || []).map((c: any) => c.country).filter(Boolean),
        },
      };
    }
    req = req.in('session_id', matchedSessionIdsByMsg);
  }

  const [{ data: sessions, error: sessErr, count }, { data: countriesData, error: countryErr }] =
    await Promise.all([
      req.range(skip, skip + limit - 1),
      supabase.rpc('get_chat_session_countries'),
    ]);
  throwIfDbError(sessErr);
  throwIfDbError(countryErr);

  const sessionRows = (sessions || []).map(mapChatSession).filter(Boolean) as any[];
  const sessionIds = sessionRows.map((s) => s.sessionId);

  let statsMap = new Map<string, any>();
  if (sessionIds.length > 0) {
    const { data: statsRows, error: statsErr } = await supabase.rpc('get_chat_session_stats', {
      session_ids: sessionIds,
    });
    throwIfDbError(statsErr);
    statsMap = new Map((statsRows || []).map((item: any) => [item.session_id, item]));
  }

  const data = sessionRows.map((s) => {
    const st = statsMap.get(s.sessionId);
    const kbCount = Number(st?.kb_count ?? 0);
    return {
      ...s,
      messageCount: Number(st?.message_count ?? 0),
      kbCount,
      assistantCount: Number(st?.assistant_count ?? 0),
      usedKnowledge: kbCount > 0,
    };
  });

  const total = count ?? 0;
  return {
    data,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      retentionDays: env.CHAT_LOG_RETENTION_DAYS,
      countries: ((countriesData || []) as any[]).map((c) => c.country).filter(Boolean).sort(),
    },
  };
}

export async function getChatSessionDetail(sessionId: string) {
  const supabase = getSupabaseClient();
  const { data: session, error: sessErr } = await supabase
    .from('chat_sessions')
    .select('*')
    .eq('session_id', sessionId)
    .maybeSingle();
  throwIfDbError(sessErr);

  if (!session) {
    throw new AppError('Chat session not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  const { data: messages, error: msgErr } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true });
  throwIfDbError(msgErr);

  return {
    session: mapChatSession(session),
    messages: (messages || []).map(mapChatMessage),
  };
}

export async function deleteChatSession(sessionId: string) {
  const supabase = getSupabaseClient();
  const { count: msgCount, error: msgErr } = await supabase
    .from('chat_messages')
    .delete({ count: 'exact' })
    .eq('session_id', sessionId);
  throwIfDbError(msgErr);

  const { data: deletedSess, error: sessErr } = await supabase
    .from('chat_sessions')
    .delete()
    .eq('session_id', sessionId)
    .select('id')
    .maybeSingle();
  throwIfDbError(sessErr);

  if (!deletedSess) {
    throw new AppError('Chat session not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return { deleted: true, deletedMessages: msgCount ?? 0 };
}

export async function deleteAllChatSessions() {
  const supabase = getSupabaseClient();
  const [{ count: msgCount, error: msgErr }, { count: sessCount, error: sessErr }] = await Promise.all([
    supabase
      .from('chat_messages')
      .delete({ count: 'exact' })
      .neq('id', '00000000-0000-0000-0000-000000000000'),
    supabase
      .from('chat_sessions')
      .delete({ count: 'exact' })
      .neq('id', '00000000-0000-0000-0000-000000000000'),
  ]);
  throwIfDbError(msgErr);
  throwIfDbError(sessErr);

  return {
    deletedMessages: msgCount ?? 0,
    deletedSessions: sessCount ?? 0,
  };
}
