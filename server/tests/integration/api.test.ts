import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import sharp from 'sharp';
import { DateTime } from 'luxon';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../../src/app.js';
import { connectDatabase, disconnectDatabase } from '../../src/config/db.js';
import { User, Booking } from '../../src/models/index.js';
import { runSeed } from '../../src/scripts/seed.js';

let mongod;
let app;
let agent;

function getNextWeekdayWita() {
  let dt = DateTime.now().setZone('Asia/Makassar').plus({ days: 2 }).startOf('day');
  while (dt.weekday > 5) {
    dt = dt.plus({ days: 1 });
  }
  return dt.toFormat('yyyy-MM-dd');
}

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await connectDatabase(mongod.getUri());
  await Booking.syncIndexes();

  const passwordHash = await bcrypt.hash('TestAdminPass123!', 10);
  await User.create({
    email: 'admin@test.local',
    passwordHash,
    name: 'Test Owner',
    role: 'owner',
  });

  await runSeed();
  app = createApp();
  agent = request.agent(app);
}, 120_000);

afterAll(async () => {
  await disconnectDatabase();
  if (mongod) {
    await mongod.stop();
  }
});

describe('Auth & Admin Guard', () => {
  it('rejects unauthenticated requests to /api/admin/overview', async () => {
    const res = await request(app).get('/api/admin/overview');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('logs in with httpOnly cookie and returns /api/auth/me', async () => {
    const loginRes = await agent.post('/api/auth/login').send({
      email: 'admin@test.local',
      password: 'TestAdminPass123!',
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.headers['set-cookie']?.[0]).toMatch(/pdwi_session=.*HttpOnly/i);
    expect(loginRes.body.data.user.email).toBe('admin@test.local');

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.role).toBe('owner');
  });
});

describe('Public Seeded Endpoints', () => {
  it('serves profile, experiences, education, skills, and creative items', async () => {
    const [profile, exp, edu, skills, creative] = await Promise.all([
      request(app).get('/api/profile'),
      request(app).get('/api/experiences'),
      request(app).get('/api/education'),
      request(app).get('/api/skills'),
      request(app).get('/api/creative'),
    ]);

    expect(profile.status).toBe(200);
    expect(profile.body.data.fullName).toBe('M. Dwi Cahya Winantio');
    expect(exp.body.data.length).toBeGreaterThanOrEqual(2);
    expect(edu.body.data.length).toBeGreaterThanOrEqual(2);
    expect(skills.body.data.length).toBeGreaterThanOrEqual(10);
    expect(creative.body.data.length).toBeGreaterThanOrEqual(2);
  });
});

describe('Admin Projects CRUD & Public Visibility', () => {
  let createdId;

  it('creates a draft project, hides it publicly until published, and enforces unique slug', async () => {
    const createRes = await agent.post('/api/admin/projects').send({
      title: 'Portfolio Engine Test',
      summary: 'A clean test project summary for integration verification.',
      category: 'web-app',
      year: 2026,
      stack: ['React', 'Node.js'],
      featured: true,
      status: 'draft',
    });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.slug).toBe('portfolio-engine-test');
    createdId = createRes.body.data._id;

    const dupRes = await agent.post('/api/admin/projects').send({
      title: 'Portfolio Engine Test',
      summary: 'Duplicate slug should return 409 conflict.',
      category: 'web-app',
      year: 2026,
    });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe('CONFLICT');

    const publicDraft = await request(app).get('/api/projects');
    expect(publicDraft.body.data).toHaveLength(6);
    expect(
      publicDraft.body.data.some((p: any) => p.slug === 'portfolio-engine-test')
    ).toBe(false);

    const publishRes = await agent
      .patch(`/api/admin/projects/${createdId}`)
      .send({ status: 'published' });
    expect(publishRes.status).toBe(200);
    expect(publishRes.body.data.status).toBe('published');

    const slugRes = await request(app).get('/api/projects/portfolio-engine-test');
    expect(slugRes.status).toBe(200);
    expect(slugRes.body.data.project.title).toBe('Portfolio Engine Test');

    const delRes = await agent.delete(`/api/admin/projects/${createdId}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.deleted).toBe(true);

    const afterDeleteRes = await request(app).get('/api/projects/portfolio-engine-test');
    expect(afterDeleteRes.status).toBe(404);
  });
});

describe('Media WebP Upload & Delete', () => {
  it('converts an uploaded PNG to WebP and cleans up on delete', async () => {
    const pngBuffer = await sharp({
      create: { width: 16, height: 16, channels: 3, background: { r: 10, g: 10, b: 10 } },
    })
      .png()
      .toBuffer();

    const uploadRes = await agent
      .post('/api/admin/media')
      .field('alt', 'Monochrome test square')
      .attach('file', pngBuffer, { filename: 'square.png', contentType: 'image/png' });

    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.data.mimeType).toBe('image/webp');
    expect(uploadRes.body.data.url).toMatch(/^\/uploads\/.+\.webp$/);

    const mediaId = uploadRes.body.data._id;
    const delRes = await agent.delete(`/api/admin/media/${mediaId}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.deleted).toBe(true);
  });
});

describe('Contact & Admin Messages Inbox', () => {
  it('accepts contact form and lists it in admin messages', async () => {
    const res = await request(app).post('/api/contact').send({
      name: 'Budi Santoso',
      email: 'budi@example.com',
      subject: 'Project Inquiry',
      body: 'Halo Dwi, saya ingin berdiskusi tentang proyek web app.',
    });

    expect(res.status).toBe(201);
    const msgId = res.body.data._id;

    const listRes = await agent.get('/api/admin/messages');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.some((m) => m._id === msgId)).toBe(true);

    const patchRes = await agent
      .patch(`/api/admin/messages/${msgId}`)
      .send({ isRead: true, status: 'replied' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.isRead).toBe(true);
  });
});

describe('Booking Engine & Anti Double-Booking', () => {
  it('generates WITA slots, prevents double-booking (409), and frees slot when declined', async () => {
    const targetDate = getNextWeekdayWita();
    const availRes = await request(app).get(`/api/availability?date=${targetDate}`);

    expect(availRes.status).toBe(200);
    expect(availRes.body.data.timezone).toBe('Asia/Makassar');
    const firstSlot = availRes.body.data.slots.find((s) => s.available);
    expect(firstSlot).toBeDefined();

    const firstBooking = await request(app).post('/api/bookings').send({
      start: firstSlot.start,
      visitorTimezone: 'Asia/Singapore',
      name: 'Client One',
      email: 'client1@example.com',
      topic: 'Architecture review',
    });
    expect(firstBooking.status).toBe(201);
    const bookingId = firstBooking.body.data._id;

    const secondBooking = await request(app).post('/api/bookings').send({
      start: firstSlot.start,
      visitorTimezone: 'Asia/Singapore',
      name: 'Client Two',
      email: 'client2@example.com',
      topic: 'Competing booking',
    });
    expect(secondBooking.status).toBe(409);
    expect(secondBooking.body.error.code).toBe('SLOT_UNAVAILABLE');

    const declineRes = await agent
      .patch(`/api/admin/bookings/${bookingId}`)
      .send({ status: 'declined' });
    expect(declineRes.status).toBe(200);

    const rebookRes = await request(app).post('/api/bookings').send({
      start: firstSlot.start,
      visitorTimezone: 'Asia/Singapore',
      name: 'Client Three',
      email: 'client3@example.com',
      topic: 'Rebooked after decline',
    });
    expect(rebookRes.status).toBe(201);
  });
});
