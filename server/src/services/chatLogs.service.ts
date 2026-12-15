import { env } from '../config/env.js';
import { ChatMessage, ChatSession } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { parsePagination } from '../utils/pagination.js';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listChatSessions(query: {
  page?: unknown;
  limit?: unknown;
  q?: unknown;
  country?: unknown;
  usedKnowledge?: unknown;
  date?: unknown;
}) {
  const { page, limit, skip } = parsePagination({
    page: query.page as string | number | undefined,
    limit: (query.limit as string | number | undefined) || 15,
  });

  const sessionFilter: Record<string, unknown> = {};

  if (typeof query.country === 'string' && query.country.trim() && query.country !== 'all') {
    sessionFilter.country = query.country.trim();
  }

  if (typeof query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(query.date)) {
    const start = new Date(`${query.date}T00:00:00.000Z`);
    const end = new Date(`${query.date}T23:59:59.999Z`);
    sessionFilter.lastMessageAt = { $gte: start, $lte: end };
  }

  let matchedSessionIdsByMsg: string[] | null = null;
  if (query.usedKnowledge === 'true' || query.usedKnowledge === 'false') {
    const flag = query.usedKnowledge === 'true';
    const ids = await ChatMessage.distinct('sessionId', {
      role: 'assistant',
      usedKnowledge: flag,
    });
    matchedSessionIdsByMsg = ids as string[];
  }

  if (typeof query.q === 'string' && query.q.trim()) {
    const regex = new RegExp(escapeRegex(query.q.trim()), 'i');
    const [msgSessionIds, directSessions] = await Promise.all([
      ChatMessage.distinct('sessionId', { content: regex }),
      ChatSession.find({
        $or: [{ ip: regex }, { city: regex }, { country: regex }, { region: regex }],
      })
        .select('sessionId')
        .lean(),
    ]);

    const unionSet = new Set<string>([
      ...(msgSessionIds as string[]),
      ...directSessions.map((s: any) => s.sessionId),
    ]);

    if (matchedSessionIdsByMsg !== null) {
      const allowed = new Set(matchedSessionIdsByMsg);
      matchedSessionIdsByMsg = [...unionSet].filter((id) => allowed.has(id));
    } else {
      matchedSessionIdsByMsg = [...unionSet];
    }
  }

  if (matchedSessionIdsByMsg !== null) {
    sessionFilter.sessionId = { $in: matchedSessionIdsByMsg };
  }

  const [sessions, total, countries] = await Promise.all([
    ChatSession.find(sessionFilter)
      .sort({ lastMessageAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ChatSession.countDocuments(sessionFilter),
    ChatSession.distinct('country'),
  ]);

  const sessionIds = sessions.map((s: any) => s.sessionId);
  const statsAgg =
    sessionIds.length > 0
      ? await ChatMessage.aggregate([
          { $match: { sessionId: { $in: sessionIds } } },
          { $sort: { createdAt: -1 } },
          {
            $group: {
              _id: '$sessionId',
              messageCount: { $sum: 1 },
              kbCount: {
                $sum: {
                  $cond: [{ $and: [{ $eq: ['$role', 'assistant'] }, '$usedKnowledge'] }, 1, 0],
                },
              },
              assistantCount: {
                $sum: { $cond: [{ $eq: ['$role', 'assistant'] }, 1, 0] },
              },
              lastUserMessage: {
                $first: { $cond: [{ $eq: ['$role', 'user'] }, '$content', null] },
              },
            },
          },
        ])
      : [];

  const statsMap = new Map(statsAgg.map((item: any) => [item._id, item]));

  const data = sessions.map((s: any) => {
    const st = statsMap.get(s.sessionId);
    return {
      ...s,
      messageCount: st?.messageCount ?? 0,
      kbCount: st?.kbCount ?? 0,
      assistantCount: st?.assistantCount ?? 0,
      usedKnowledge: (st?.kbCount ?? 0) > 0,
    };
  });

  return {
    data,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      retentionDays: env.CHAT_LOG_RETENTION_DAYS,
      countries: (countries as string[]).filter(Boolean).sort(),
    },
  };
}

export async function getChatSessionDetail(sessionId: string) {
  const session = await ChatSession.findOne({ sessionId }).lean();
  if (!session) {
    throw new AppError('Chat session not found', { statusCode: 404, code: 'NOT_FOUND' });
  }

  const messages = await ChatMessage.find({ sessionId }).sort({ createdAt: 1 }).lean();
  return { session, messages };
}

export async function deleteChatSession(sessionId: string) {
  const [msgRes, sessRes] = await Promise.all([
    ChatMessage.deleteMany({ sessionId }),
    ChatSession.deleteOne({ sessionId }),
  ]);
  if ((sessRes.deletedCount ?? 0) === 0) {
    throw new AppError('Chat session not found', { statusCode: 404, code: 'NOT_FOUND' });
  }
  return { deleted: true, deletedMessages: msgRes.deletedCount ?? 0 };
}

export async function deleteAllChatSessions() {
  const [msgRes, sessRes] = await Promise.all([
    ChatMessage.deleteMany({}),
    ChatSession.deleteMany({}),
  ]);
  return {
    deletedMessages: msgRes.deletedCount ?? 0,
    deletedSessions: sessRes.deletedCount ?? 0,
  };
}
