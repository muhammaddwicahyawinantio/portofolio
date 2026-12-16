import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { pinoHttp } from 'pino-http';
import { env, allowedOrigins } from './config/env.js';
import { logger } from './config/logger.js';
import { globalApiLimiter } from './middleware/rateLimit.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import apiRoutes from './routes/index.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  if (env.TRUST_PROXY > 0) {
    app.set('trust proxy', env.TRUST_PROXY);
  }

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'wasm-unsafe-eval'", 'https://www.googletagmanager.com'],
          styleSrc: ["'self'", "'unsafe-inline'", 'https:'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
          mediaSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: [
            "'self'",
            'data:',
            'blob:',
            'https:',
            'https://www.google-analytics.com',
            'https://*.google-analytics.com',
            'https://*.analytics.google.com',
          ],
          workerSrc: ["'self'", 'blob:'],
          fontSrc: ["'self'", 'https:', 'data:'],
        },
      },
    })
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
      exposedHeaders: ['X-Payload-Seed', 'Content-Length'],
    })
  );
  app.use(
    compression({
      filter: (req, res) => {
        if (res.getHeader('Content-Type') === 'text/event-stream') return false;
        return compression.filter(req, res);
      },
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(pinoHttp({ logger }));

  const uploadPath = path.resolve(process.cwd(), env.UPLOAD_DIR);
  const cvPath = path.resolve(uploadPath, 'cv');
  app.use(
    '/',
    express.static(cvPath, {
      index: false,
      setHeaders: (res, filePath) => {
        if (filePath.toLowerCase().endsWith('.pdf')) {
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', 'inline');
        }
      },
    })
  );
  app.use(
    '/uploads',
    express.static(uploadPath, {
      maxAge: '365d',
      immutable: true,
      acceptRanges: true,
      setHeaders: (res, filePath) => {
        res.setHeader('Vary', 'Origin');
        if (filePath.toLowerCase().endsWith('.mp3')) {
          res.setHeader('Content-Type', 'audio/mpeg');
          res.setHeader('Accept-Ranges', 'bytes');
        }
      },
    })
  );

  const rivePublicCandidates = [
    path.resolve(process.cwd(), 'client/public/rive-game'),
    path.resolve(process.cwd(), '../client/public/rive-game'),
  ];
  const rivePublicPath = rivePublicCandidates.find((p) => fs.existsSync(p));
  if (rivePublicPath) {
    app.use('/rive-game', (_req, res) => {
      res.status(404).end();
    });
    app.use('/game-thumbs', (req, res, next) => {
      const lower = req.path.toLowerCase();
      if (lower.endsWith('.riv') || lower.endsWith('.wasm')) {
        res.status(404).end();
        return;
      }
      next();
    });
    app.use(
      '/game-thumbs',
      express.static(rivePublicPath, {
        maxAge: '1d',
        setHeaders: (res) => {
          res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
        },
      })
    );
  }

  app.use('/api', globalApiLimiter, apiRoutes);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
