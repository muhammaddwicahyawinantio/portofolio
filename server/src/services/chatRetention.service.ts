import cron, { type ScheduledTask } from 'node-cron';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { ChatMessage, ChatSession } from '../models/index.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

let retentionTask: ScheduledTask | null = null;

export async function cleanupExpiredChatLogs(
  retentionDays: number = env.CHAT_LOG_RETENTION_DAYS
): Promise<{ deletedMessages: number; deletedSessions: number }> {
  const safeDays = Math.max(1, Math.floor(retentionDays));
  const cutoff = new Date(Date.now() - safeDays * MS_PER_DAY);

  const [msgRes, sessRes] = await Promise.all([
    ChatMessage.deleteMany({ createdAt: { $lt: cutoff } }),
    ChatSession.deleteMany({ lastMessageAt: { $lt: cutoff } }),
  ]);

  const deletedMessages = msgRes.deletedCount ?? 0;
  const deletedSessions = sessRes.deletedCount ?? 0;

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

  // Run once at startup without blocking boot
  void cleanupExpiredChatLogs().catch((err) => {
    logger.warn({ err: err instanceof Error ? err.message : String(err) }, 'Initial chat log cleanup skipped');
  });

  if (retentionTask) {
    retentionTask.stop();
  }

  // Run daily at 03:00 server time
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
