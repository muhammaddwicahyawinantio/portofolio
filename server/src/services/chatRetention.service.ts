import cron, { type ScheduledTask } from 'node-cron';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { getSupabaseClient } from '../config/supabase.js';
import { throwIfDbError } from '../repositories/dbErrors.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

let retentionTask: ScheduledTask | null = null;

export async function cleanupExpiredChatLogs(
  retentionDays: number = env.CHAT_LOG_RETENTION_DAYS
): Promise<{ deletedMessages: number; deletedSessions: number }> {
  const supabase = getSupabaseClient();
  const safeDays = Math.max(1, Math.floor(retentionDays));
  const cutoffIso = new Date(Date.now() - safeDays * MS_PER_DAY).toISOString();

  const [msgRes, sessRes] = await Promise.all([
    supabase.from('chat_messages').delete({ count: 'exact' }).lt('created_at', cutoffIso),
    supabase.from('chat_sessions').delete({ count: 'exact' }).lt('last_message_at', cutoffIso),
  ]);

  throwIfDbError(msgRes.error);
  throwIfDbError(sessRes.error);

  const deletedMessages = msgRes.count ?? 0;
  const deletedSessions = sessRes.count ?? 0;

  if (deletedMessages > 0 || deletedSessions > 0) {
    logger.info(
      { retentionDays: safeDays, deletedMessages, deletedSessions },
      'Cleaned up expired chat logs'
    );
  }

  return { deletedMessages, deletedSessions };
}

export function startChatRetentionCron(): void {
  if (env.NODE_ENV === 'test') return;

  void cleanupExpiredChatLogs().catch((err) => {
    logger.warn({ err: err instanceof Error ? err.message : String(err) }, 'Initial chat log cleanup skipped');
  });

  if (retentionTask) {
    retentionTask.stop();
  }

  retentionTask = cron.schedule('0 3 * * *', () => {
    void cleanupExpiredChatLogs().catch((err) => {
      logger.warn({ err: err instanceof Error ? err.message : String(err) }, 'Scheduled chat log cleanup failed');
    });
  });
}

export function stopChatRetentionCron(): void {
  retentionTask?.stop();
  retentionTask = null;
}
