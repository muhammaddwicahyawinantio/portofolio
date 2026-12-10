import {
  Experience,
  Education,
  Skill,
  CreativeItem,
  Message,
} from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { hashIp } from '../utils/hashIp.js';
import { getPublicProfile } from '../services/profile.service.js';
import { listPublicProjects, getPublicProjectBySlug } from '../services/project.service.js';
import { getAvailableSlots, createBooking } from '../services/booking.service.js';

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
  const data = await CreativeItem.find({ status: 'published' })
    .populate('coverMediaId', 'url alt')
    .sort({ order: 1 })
    .lean();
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

export const postContact = asyncHandler(async (req, res) => {
  const doc = await Message.create({
    ...req.validated.body,
    ipHash: hashIp(req.ip),
  });
  res.status(201).json({
    data: {
      _id: doc._id,
      status: doc.status,
      createdAt: doc.createdAt,
    },
    error: null,
  });
});
