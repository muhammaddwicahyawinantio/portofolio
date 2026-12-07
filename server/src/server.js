import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { logger } from './config/logger.js';

async function start() {
  try {
    await connectDatabase();
  } catch (err) {
    logger.warn({ err: err.message }, 'MongoDB unavailable on startup; continuing in degraded mode');
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'portofoliodwi API server listening');
  });

  async function shutdown(signal) {
    logger.info({ signal }, 'Shutting down server');
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
