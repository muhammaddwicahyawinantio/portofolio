import { getSupabaseClient } from '../config/supabase.js';
import { throwIfDbError } from '../repositories/dbErrors.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export async function getOverviewStats() {
  const supabase = getSupabaseClient();
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const oneWeekAgo = new Date(now.getTime() - SEVEN_DAYS_MS).toISOString();

  const [
    projectsRes,
    bookingsRes,
    chatsWeekRes,
    chatsTodayRes,
    sessionsRes,
    assistantRes,
    kbAssistantRes,
  ] = await Promise.all([
    supabase.from('projects').select('id', { count: 'exact', head: true }),
    supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase
      .from('chat_messages')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'user')
      .gte('created_at', oneWeekAgo),
    supabase
      .from('chat_messages')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'user')
      .gte('created_at', startOfToday),
    supabase.from('chat_sessions').select('id', { count: 'exact', head: true }),
    supabase.from('chat_messages').select('id', { count: 'exact', head: true }).eq('role', 'assistant'),
    supabase
      .from('chat_messages')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'assistant')
      .eq('used_knowledge', true),
  ]);

  throwIfDbError(projectsRes.error);
  throwIfDbError(bookingsRes.error);
  throwIfDbError(chatsWeekRes.error);
  throwIfDbError(chatsTodayRes.error);
  throwIfDbError(sessionsRes.error);
  throwIfDbError(assistantRes.error);
  throwIfDbError(kbAssistantRes.error);

  const totalAssistantMsgs = assistantRes.count ?? 0;
  const kbAssistantMsgs = kbAssistantRes.count ?? 0;
  const knowledgeUsagePct =
    totalAssistantMsgs > 0 ? Math.round((kbAssistantMsgs / totalAssistantMsgs) * 100) : 0;

  return {
    totalProjects: projectsRes.count ?? 0,
    pendingBookings: bookingsRes.count ?? 0,
    chatsThisWeek: chatsWeekRes.count ?? 0,
    chatsToday: chatsTodayRes.count ?? 0,
    totalChatSessions: sessionsRes.count ?? 0,
    knowledgeUsagePct,
  };
}
