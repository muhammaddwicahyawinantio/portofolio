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
import { seedDummyMusic } from '../../src/scripts/seedMusic.js';

let app: ReturnType<typeof createApp>;
let agent: ReturnType<typeof request.agent>;

function buildValidMp3Buffer(bytes = 64): Buffer {
  const buf = Buffer.alloc(bytes);
  buf.write('ID3', 0, 3, 'ascii');
  buf[3] = 3; // ID3v2.3
  return buf;
}

beforeAll(async () => {
  setupMockSupabase();
  await connectDatabase();

  const passwordHash = await bcrypt.hash('TestAdminPass123!', 10);
  await getSupabaseClient().from('users').insert({
    email: 'music-admin@test.local',
    password_hash: passwordHash,
    name: 'Test Owner',
    role: 'owner',
  });

  await seedDummyMusic();
  await seedDummyMusic(); // Idempotent check

  app = createApp();
  agent = request.agent(app);

  await agent.post('/api/auth/login').send({
    email: 'music-admin@test.local',
    password: 'TestAdminPass123!',
  });
}, 120_000);

afterAll(async () => {
  await disconnectDatabase();
});

describe('Track API, MP3/Thumbnail Validation & Dummy Music Seed', () => {
  it('seeds 4 dummy tracks idempotently and serves MP3 with Content-Type and Range support', async () => {
    const { count } = await getSupabaseClient()
      .from('tracks')
      .select('id', { count: 'exact', head: true });
    expect(count).toBe(4);

    const res = await request(app).get('/api/tracks');
    expect(res.status).toBe(200);
    expect(res.body.error).toBeNull();
    expect(res.body.data).toHaveLength(4);
    expect(res.body.data[0].title).toBe('Midnight Compile');
    expect(res.body.data[0].audioUrl).toMatch(/^\/uploads\/seed\/music\/.*\.mp3$/);

    // Verify Range request + Content-Type: audio/mpeg on static upload
    const audioRes = await request(app)
      .get(res.body.data[0].audioUrl)
      .set('Range', 'bytes=0-99');
    expect(audioRes.status).toBe(206);
    expect(audioRes.headers['content-type']).toMatch(/audio\/mpeg/);
    expect(audioRes.headers['accept-ranges']).toBe('bytes');
  });

  it('blocks unauthenticated access to admin track endpoints', async () => {
    const res = await request(app).get('/api/admin/tracks');
    expect(res.status).toBe(401);
  });

  it('validates MP3 & thumbnail uploads, supports CRUD/reorder, and cleans up files on delete', async () => {
    // 1. Create track
    const createRes = await agent.post('/api/admin/tracks').send({
      title: 'Real Custom Track',
      artist: 'Dwi Script',
      published: false,
    });
    expect(createRes.status).toBe(201);
    const trackId = createRes.body.data._id as string;

    // 2. Reject non-.mp3 extension
    const badExt = await agent
      .post(`/api/admin/tracks/${trackId}/audio`)
      .attach('file', buildValidMp3Buffer(), {
        filename: 'song.wav',
        contentType: 'audio/mpeg',
      });
    expect(badExt.status).toBe(400);
    expect(badExt.body.error.code).toBe('INVALID_MP3_FILE');

    // 3. Reject non-audio/mpeg MIME
    const badMime = await agent
      .post(`/api/admin/tracks/${trackId}/audio`)
      .attach('file', buildValidMp3Buffer(), {
        filename: 'song.mp3',
        contentType: 'text/plain',
      });
    expect(badMime.status).toBe(400);
    expect(badMime.body.error.code).toBe('INVALID_MP3_MIME');

    // 4. Reject invalid MP3 magic bytes
    const badMagic = await agent
      .post(`/api/admin/tracks/${trackId}/audio`)
      .attach('file', Buffer.from('NOT_AN_MP3_HEADER_DATA'), {
        filename: 'fake.mp3',
        contentType: 'audio/mpeg',
      });
    expect(badMagic.status).toBe(400);
    expect(badMagic.body.error.code).toBe('INVALID_MP3_MAGIC');

    // 5. Accept valid MP3
    const goodMp3 = await agent
      .post(`/api/admin/tracks/${trackId}/audio`)
      .attach('file', buildValidMp3Buffer(128), {
        filename: 'My Track!!.mp3',
        contentType: 'audio/mpeg',
      });
    expect(goodMp3.status).toBe(200);
    expect(goodMp3.body.data.audioUrl).toMatch(/^\/uploads\/music\/.*my-track\.mp3$/);
    expect(goodMp3.body.data.audioSize).toBe(128);

    const mp3DiskPath = path.resolve(
      process.cwd(),
      env.UPLOAD_DIR,
      goodMp3.body.data.audioStorageKey
    );
    expect((await fs.stat(mp3DiskPath)).size).toBe(128);

    // 6. Reject invalid thumbnail magic bytes
    const badThumb = await agent
      .post(`/api/admin/tracks/${trackId}/thumbnail`)
      .attach('file', Buffer.from('NOT_A_PNG_OR_JPG'), {
        filename: 'bad.png',
        contentType: 'image/png',
      });
    expect(badThumb.status).toBe(400);

    // 7. Accept valid PNG thumbnail
    const pngBuf = await sharp({
      create: { width: 16, height: 16, channels: 3, background: { r: 20, g: 20, b: 20 } },
    })
      .png()
      .toBuffer();

    const goodThumb = await agent
      .post(`/api/admin/tracks/${trackId}/thumbnail`)
      .attach('file', pngBuf, {
        filename: 'cover.png',
        contentType: 'image/png',
      });
    expect(goodThumb.status).toBe(200);
    expect(goodThumb.body.data.thumbnailUrl).toMatch(/^\/uploads\/music\/.*-cover\.webp$/);

    const thumbDiskPath = path.resolve(
      process.cwd(),
      env.UPLOAD_DIR,
      goodThumb.body.data.thumbnailStorageKey
    );
    expect((await fs.stat(thumbDiskPath)).size).toBeGreaterThan(0);

    // 8. --remove deletes ONLY dummy tracks, keeping real tracks untouched
    await seedDummyMusic({ remove: true });
    const { data: remaining } = await getSupabaseClient().from('tracks').select('*');
    expect(remaining).toHaveLength(1);
    expect(remaining![0]?.id).toBe(trackId);

    // 9. Delete real track & verify files removed
    const delRes = await agent.delete(`/api/admin/tracks/${trackId}`);
    expect(delRes.status).toBe(200);
    await expect(fs.stat(mp3DiskPath)).rejects.toThrow();
    await expect(fs.stat(thumbDiskPath)).rejects.toThrow();
  });
});
