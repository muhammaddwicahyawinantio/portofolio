import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import sharp from 'sharp';
import { createApp } from '../../src/app.js';
import { connectDatabase, disconnectDatabase } from '../../src/config/db.js';
import { getSupabaseClient } from '../../src/config/supabase.js';
import { setupMockSupabase } from '../helpers/mockSupabase.js';
import { env } from '../../src/config/env.js';
import { runSeed } from '../../src/scripts/seed.js';

let app: ReturnType<typeof createApp>;
let agent: ReturnType<typeof request.agent>;

beforeAll(async () => {
  setupMockSupabase();
  await connectDatabase();

  const passwordHash = await bcrypt.hash('TestAdminPass123!', 10);
  await getSupabaseClient().from('users').insert({
    email: 'works-admin@test.local',
    password_hash: passwordHash,
    name: 'Test Owner',
    role: 'owner',
  });

  app = createApp();
  agent = request.agent(app);

  await agent.post('/api/auth/login').send({
    email: 'works-admin@test.local',
    password: 'TestAdminPass123!',
  });
}, 120_000);

afterAll(async () => {
  await disconnectDatabase();
});

describe('Works API (public + admin CRUD + upload)', () => {
  it('blocks unauthenticated admin works access', async () => {
    const res = await request(app).get('/api/admin/works');
    expect(res.status).toBe(401);
  });

  it('creates, lists, filters featured, reorders, toggles publish, uploads, and deletes works', async () => {
    const imgBuf = await sharp({
      create: { width: 160, height: 100, channels: 3, background: { r: 200, g: 200, b: 200 } },
    })
      .png()
      .toBuffer();

    const uploadRes = await agent
      .post('/api/admin/works/upload')
      .attach('file', imgBuf, { filename: 'cover.png', contentType: 'image/png' });

    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.data.url).toMatch(/^\/uploads\/works\/.+\.webp$/);
    const uploadedKey = uploadRes.body.data.publicId as string;

    const create1 = await agent.post('/api/admin/works').send({
      title: 'MOSH MADNESS',
      category: 'E-commerce',
      year: '2026',
      shortDescription: 'Streetwear brand storefront',
      description: 'Storefront for a streetwear label.',
      image: uploadRes.body.data,
      tone: '#cfcfcf',
      stack: ['Next.js', 'Tailwind CSS'],
      featured: true,
      published: true,
    });

    expect(create1.status).toBe(201);
    expect(create1.body.data.slug).toBe('mosh-madness');

    // Duplicate slug -> 409
    const dupRes = await agent.post('/api/admin/works').send({
      title: 'MOSH MADNESS',
      category: 'E-commerce',
      year: '2026',
      image: { url: 'https://example.com/a.webp' },
    });
    expect(dupRes.status).toBe(409);

    // Invalid payload -> 400
    const badRes = await agent.post('/api/admin/works').send({
      title: '',
      category: 'E-commerce',
    });
    expect(badRes.status).toBe(400);

    const create2 = await agent.post('/api/admin/works').send({
      title: 'Luna AI',
      category: 'AI Chatbot',
      year: '2026',
      shortDescription: 'Conversational assistant',
      image: { url: 'https://example.com/luna.webp', alt: 'Luna AI' },
      featured: false,
      published: true,
    });
    expect(create2.status).toBe(201);

    const id1 = create1.body.data._id;
    const id2 = create2.body.data._id;

    // Reorder: put Luna AI first
    const reorderRes = await agent.patch('/api/admin/works/reorder').send([
      { id: id2, order: 0 },
      { id: id1, order: 1 },
    ]);
    expect(reorderRes.status).toBe(200);
    expect(reorderRes.body.data[0].slug).toBe('luna-ai');

    // Public /api/works and /api/works/:slug now read from the unified Project collection
    const createdProj = await agent.post('/api/admin/projects').send({
      title: 'Unified Sync Work',
      summary: 'Created once in Projects and served on Works.',
      category: 'web-app',
      year: 2026,
      status: 'published',
      featured: true,
    });
    expect(createdProj.status).toBe(201);
    const syncedDetail = await request(app).get('/api/works/unified-sync-work');
    expect(syncedDetail.status).toBe(200);
    expect(syncedDetail.body.data.title).toBe('Unified Sync Work');

    await agent.delete(`/api/admin/projects/${createdProj.body.data._id}`);
    const afterDelete = await request(app).get('/api/works/unified-sync-work');
    expect(afterDelete.status).toBe(404);

    // Delete first work -> also deletes uploaded WebP file
    const delRes = await agent.delete(`/api/admin/works/${id1}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.deleted).toBe(true);

    const filePath = path.resolve(process.cwd(), env.UPLOAD_DIR, uploadedKey);
    await expect(fs.access(filePath)).rejects.toThrow();

    await runSeed();
    const seededWorks = await request(app).get('/api/works');
    expect(seededWorks.status).toBe(200);
    expect(seededWorks.body.data).toHaveLength(6);
    expect(seededWorks.body.data[0].slug).toBe('karta-ledger-engine');
    expect(seededWorks.body.data[0].image.url).toBe('/uploads/seed/karta-ledger-engine.webp');

    const featList = await request(app).get('/api/works?featured=true&limit=5');
    expect(featList.status).toBe(200);
    expect(featList.body.data).toHaveLength(5);

    const detailOk = await request(app).get('/api/works/karta-ledger-engine');
    expect(detailOk.status).toBe(200);
    expect(detailOk.body.data.title).toBe('Karta Ledger Engine');

    await getSupabaseClient()
      .from('works')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
  });
});
