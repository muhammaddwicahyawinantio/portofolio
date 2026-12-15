import { Project, Booking, ChatMessage, ChatSession } from '../models/index.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export async function getOverviewStats() {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const oneWeekAgo = new Date(now.getTime() - SEVEN_DAYS_MS);

  const [
    totalProjects,
    pendingBookings,
    chatsThisWeek,
    chatsToday,
    totalChatSessions,
    totalAssistantMsgs,
    kbAssistantMsgs,
  ] = await Promise.all([
    Project.countDocuments(),
    Booking.countDocuments({ status: 'pending' }),
    ChatMessage.countDocuments({ role: 'user', createdAt: { $gte: oneWeekAgo } }),
    ChatMessage.countDocuments({ role: 'user', createdAt: { $gte: startOfToday } }),
    ChatSession.countDocuments(),
    ChatMessage.countDocuments({ role: 'assistant' }),
    ChatMessage.countDocuments({ role: 'assistant', usedKnowledge: true }),
  ]);

  const knowledgeUsagePct =
    totalAssistantMsgs > 0 ? Math.round((kbAssistantMsgs / totalAssistantMsgs) * 100) : 0;

  return {
    totalProjects,
    pendingBookings,
    chatsThisWeek,
    chatsToday,
    totalChatSessions,
    knowledgeUsagePct,
  };
}
