import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../../src/app.js';
import { connectDatabase, disconnectDatabase } from '../../src/config/db.js';
import { getSupabaseClient } from '../../src/config/supabase.js';
import { setupMockSupabase } from '../helpers/mockSupabase.js';
import { env } from '../../src/config/env.js';
import { runSeed } from '../../src/scripts/seed.js';

let app: ReturnType<typeof createApp>;
let agent: ReturnType<typeof request.agent>;

function buildValidGlbBuffer(byteLength = 32): Buffer {
  const buf = Buffer.alloc(byteLength);
  buf.write('glTF', 0, 4, 'ascii');
  buf.writeUInt32LE(2, 4); // glTF version 2
  buf.writeUInt32LE(byteLength, 8);
  return buf;
}

beforeAll(async () => {
  setupMockSupabase();
  await connectDatabase();

  const passwordHash = await bcrypt.hash('TestAdminPass123!', 10);
  await getSupabaseClient().from('users').insert({
    email: 'asset3d-admin@test.local',
    password_hash: passwordHash,
    name: 'Test Owner',
    role: 'owner',
  });

  await runSeed();
  // Run seed twice to verify idempotency
  await runSeed();

  app = createApp();
  agent = request.agent(app);

  await agent.post('/api/auth/login').send({
    email: 'asset3d-admin@test.local',
    password: 'TestAdminPass123!',
  });
}, 120_000);

afterAll(async () => {
  await disconnectDatabase();
});

describe('Asset3D API & GLB Upload Validation', () => {
  it('seeds 6 published 3D assets idempotently and serves them publicly', async () => {
    const { count } = await getSupabaseClient()
      .from('assets_3d')
      .select('id', { count: 'exact', head: true });
    expect(count).toBe(6);

    const res = await request(app).get('/api/assets-3d');
    expect(res.status).toBe(200);
    expect(res.body.error).toBeNull();
    expect(res.body.data).toHaveLength(6);
    expect(res.body.data[0].order).toBe(0);
  });

  it('blocks unauthenticated access to admin assets-3d endpoints', async () => {
    const res = await request(app).get('/api/admin/assets-3d');
    expect(res.status).toBe(401);
  });

  it('supports create, update, reorder, GLB validation, upload, and delete with file cleanup', async () => {
    // 1. Create draft asset
    const createRes = await agent.post('/api/admin/assets-3d').send({
      title: 'Test Mecha Rig',
      description: 'Test asset',
      category: 'Characters',
      tags: ['test', 'rig'],
      published: false,
    });
    expect(createRes.status).toBe(201);
    const createdId = createRes.body.data._id as string;
    expect(createRes.body.data.slug).toBe('test-mecha-rig');

    // Public list still has 6 (unpublished excluded)
    const pubBefore = await request(app).get('/api/assets-3d');
    expect(pubBefore.body.data).toHaveLength(6);

    // 2. Reject non-.glb extension
    const badExtRes = await agent
      .post(`/api/admin/assets-3d/${createdId}/glb`)
      .attach('file', Buffer.from('not-a-glb'), {
        filename: 'hack.exe',
        contentType: 'model/gltf-binary',
      });
    expect(badExtRes.status).toBe(400);
    expect(badExtRes.body.error.code).toBe('INVALID_GLB_FILE');

    // 3. Reject invalid MIME
    const badMimeRes = await agent
      .post(`/api/admin/assets-3d/${createdId}/glb`)
      .attach('file', buildValidGlbBuffer(), {
        filename: 'fake.glb',
        contentType: 'image/png',
      });
    expect(badMimeRes.status).toBe(400);
    expect(badMimeRes.body.error.code).toBe('INVALID_GLB_MIME');

    // 4. Reject invalid magic bytes
    const badMagicRes = await agent
      .post(`/api/admin/assets-3d/${createdId}/glb`)
      .attach('file', Buffer.from('FAKE_BINARY_CONTENT_1234'), {
        filename: 'bad-magic.glb',
        contentType: 'model/gltf-binary',
      });
    expect(badMagicRes.status).toBe(400);
    expect(badMagicRes.body.error.code).toBe('INVALID_GLB_MAGIC');

    // 5. Accept valid GLB
    const validGlb = buildValidGlbBuffer(64);
    const uploadRes = await agent
      .post(`/api/admin/assets-3d/${createdId}/glb`)
      .attach('file', validGlb, {
        filename: 'My Cool Rig!!.glb',
        contentType: 'model/gltf-binary',
      });
    expect(uploadRes.status).toBe(200);
    expect(uploadRes.body.data.glbUrl).toMatch(/^\/uploads\/3d\/.*my-cool-rig\.glb$/);
    expect(uploadRes.body.data.glbSize).toBe(64);

    const storageKey = uploadRes.body.data.glbStorageKey as string;
    const diskPath = path.resolve(process.cwd(), env.UPLOAD_DIR, storageKey);
    const stat = await fs.stat(diskPath);
    expect(stat.size).toBe(64);

    // 6. Publish and verify in public list
    const pubUpdateRes = await agent
      .patch(`/api/admin/assets-3d/${createdId}`)
      .send({ published: true });
    expect(pubUpdateRes.status).toBe(200);
    expect(pubUpdateRes.body.data.published).toBe(true);

    const pubAfter = await request(app).get('/api/assets-3d');
    expect(pubAfter.body.data).toHaveLength(7);

    // 7. Reorder
    const allIds = pubAfter.body.data.map((a: { _id: string }) => a._id) as string[];
    const reversed = [...allIds].reverse();
    const reorderRes = await agent
      .patch('/api/admin/assets-3d/reorder')
      .send({ ids: reversed });
    expect(reorderRes.status).toBe(200);
    expect(reorderRes.body.data[0]._id).toBe(reversed[0]);

    // 8. Delete and verify file removed from disk
    const deleteRes = await agent.delete(`/api/admin/assets-3d/${createdId}`);
    expect(deleteRes.status).toBe(200);

    await expect(fs.stat(diskPath)).rejects.toThrow();
  });
});
