import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../../src/app.js';
import { env } from '../../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../../src/config/db.js';
import { User } from '../../src/models/index.js';
import { clearAnalyticsCache } from '../../src/services/analytics.service.js';

let mongod: MongoMemoryServer;
let app: ReturnType<typeof createApp>;
let agent: ReturnType<typeof request.agent>;

beforeAll(async () => {
  clearAnalyticsCache();
  mongod = await MongoMemoryServer.create();
  await connectDatabase(mongod.getUri());

  const passwordHash = await bcrypt.hash('TestAdminPass123!', 10);
  await User.create({
    email: 'analytics-admin@test.local',
    passwordHash,
    name: 'Test Owner',
    role: 'owner',
  });

  app = createApp();
  agent = request.agent(app);

  await agent.post('/api/auth/login').send({
    email: 'analytics-admin@test.local',
    password: 'TestAdminPass123!',
  });
}, 120_000);

afterAll(async () => {
  await disconnectDatabase();
  if (mongod) await mongod.stop();
});

describe('Admin GA4 Analytics Endpoints', () => {
  it('blocks unauthenticated access to /api/admin/analytics/*', async () => {
    const res = await request(app).get('/api/admin/analytics/summary?range=7d');
    expect(res.status).toBe(401);
  });

  it('validates range query parameter', async () => {
    const res = await agent.get('/api/admin/analytics/summary?range=invalid');
    expect(res.status).toBe(400);
  });

  it('returns configured: false gracefully when GA env vars are not set', async () => {
    const prevProp = env.GA_PROPERTY_ID;
    const prevCreds = env.GA_CREDENTIALS;
    env.GA_PROPERTY_ID = '';
    env.GA_CREDENTIALS = '';
    try {
      const [summary, timeseries, topPages, countries, realtime] = await Promise.all([
        agent.get('/api/admin/analytics/summary?range=7d'),
        agent.get('/api/admin/analytics/timeseries?range=28d'),
        agent.get('/api/admin/analytics/top-pages?range=90d'),
        agent.get('/api/admin/analytics/countries?range=7d'),
        agent.get('/api/admin/analytics/realtime'),
      ]);

      expect(summary.status).toBe(200);
      expect(summary.body.data).toEqual({ configured: false, range: '7d', metrics: null });

      expect(timeseries.status).toBe(200);
      expect(timeseries.body.data).toEqual({ configured: false, range: '28d', points: [] });

      expect(topPages.status).toBe(200);
      expect(topPages.body.data).toEqual({ configured: false, range: '90d', pages: [] });

      expect(countries.status).toBe(200);
      expect(countries.body.data).toEqual({ configured: false, range: '7d', countries: [] });

      expect(realtime.status).toBe(200);
      expect(realtime.body.data).toEqual({ configured: false, activeUsers: 0 });
    } finally {
      env.GA_PROPERTY_ID = prevProp;
      env.GA_CREDENTIALS = prevCreds;
    }
  });
});
