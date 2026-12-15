import {
  Experience,
  Education,
  Skill,
} from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getPublicProfile } from '../services/profile.service.js';
import { listPublicProjects, getPublicProjectBySlug } from '../services/project.service.js';
import { getAvailableSlots, createBooking } from '../services/booking.service.js';
import { listPublicAssets3D } from '../services/asset3d.service.js';
import { listPublicTracks } from '../services/track.service.js';
import { listPublicWorks, getPublicWorkBySlug } from '../services/work.service.js';
import {
  getObfuscatedGameBundle,
  listPublicCreativeItems,
  listPublicGames,
} from '../services/creative.service.js';
import { AppError } from '../utils/AppError.js';

export const getProfile = asyncHandler(async (_req, res) => {
  const data = await getPublicProfile();
  res.status(200).json({ data, error: null });
});

export const listProjects = asyncHandler(async (req, res) => {
  const result = await listPublicProjects(req.query);
  res.status(200).json({ ...result, error: null });
});

export const getProjectBySlug = asyncHandler(async (req, res) => {
  const data = await getPublicProjectBySlug(req.validated.params.slug);
  res.status(200).json({ data, error: null });
});

export const listWorks = asyncHandler(async (req, res) => {
  const data = await listPublicWorks(req.query);
  res.status(200).json({ data, error: null });
});

export const getWorkBySlug = asyncHandler(async (req, res) => {
  const data = await getPublicWorkBySlug(req.validated.params.slug);
  res.status(200).json({ data, error: null });
});

export const listExperiences = asyncHandler(async (_req, res) => {
  const data = await Experience.find({ status: 'published' }).sort({ order: 1, startDate: -1 }).lean();
  res.status(200).json({ data, error: null });
});

export const listEducation = asyncHandler(async (_req, res) => {
  const data = await Education.find({ status: 'published' }).sort({ order: 1 }).lean();
  res.status(200).json({ data, error: null });
});

export const listSkills = asyncHandler(async (req, res) => {
  const filter = req.query.marquee === 'true' ? { showInMarquee: true } : {};
  const data = await Skill.find(filter).sort({ group: 1, order: 1 }).lean();
  res.status(200).json({ data, error: null });
});

export const listCreative = asyncHandler(async (_req, res) => {
  const data = await listPublicCreativeItems();
  res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  res.status(200).json({ data, error: null });
});

export const listGames = asyncHandler(async (_req, res) => {
  const data = listPublicGames();
  res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
  res.status(200).json({ data, error: null });
});

export const getGameBundle = asyncHandler(async (req, res) => {
  const fetchDest = String(req.get('sec-fetch-dest') || '').toLowerCase();
  const clientHeader = req.get('x-game-client');
  if (fetchDest === 'document' || clientHeader !== 'dwiscript-stage') {
    throw new AppError('Direct asset download is disabled', {
      statusCode: 403,
      code: 'FORBIDDEN',
    });
  }

  const { payload, seed } = await getObfuscatedGameBundle(req.validated.params.slug);
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Length', String(payload.byteLength));
  res.setHeader('Content-Disposition', 'inline');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Payload-Seed', seed);
  res.setHeader('Access-Control-Expose-Headers', 'X-Payload-Seed, Content-Length');
  res.status(200).send(payload);
});

export const listAssets3D = asyncHandler(async (_req, res) => {
  const data = await listPublicAssets3D();
  res.status(200).json({ data, error: null });
});

export const listTracks = asyncHandler(async (_req, res) => {
  const data = await listPublicTracks();
  res.status(200).json({ data, error: null });
});

export const getAvailability = asyncHandler(async (req, res) => {
  const data = await getAvailableSlots(req.validated.query.date);
  res.status(200).json({ data, error: null });
});

export const postBooking = asyncHandler(async (req, res) => {
  const data = await createBooking(req.validated.body);
  res.status(201).json({ data, error: null });
});
