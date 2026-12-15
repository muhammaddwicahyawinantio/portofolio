import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { logger } from './config/logger.js';
import { startChatRetentionCron, stopChatRetentionCron } from './services/chatRetention.service.js';

async function start() {
  try {
    await connectDatabase();
    startChatRetentionCron();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn({ err: msg }, 'MongoDB unavailable on startup; continuing in degraded mode');
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'portofoliodwi API server listening');
  });

  async function shutdown(signal: string) {
    logger.info({ signal }, 'Shutting down server');
    stopChatRetentionCron();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    logger.error({ err: reason instanceof Error ? reason : String(reason) }, 'Unhandled promise rejection');
  });
  process.on('uncaughtException', (err) => {
    logger.fatal({ err }, 'Uncaught exception; shutting down');
    stopChatRetentionCron();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(1);
    });
    setTimeout(() => process.exit(1), 5000).unref();
  });
}

start();
