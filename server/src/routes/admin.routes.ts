import { Router } from 'express';
import { requireAuth, requireOwner, verifyAdminOrigin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  uploadSingleImage,
  uploadSingleGlb,
  uploadSingleMp3,
  uploadSinglePdf,
  uploadTrackThumbnail,
  uploadWorkImage,
} from '../middleware/upload.js';
import {
  idParamsSchema,
  projectCreateSchema,
  projectUpdateSchema,
  experienceCreateSchema,
  experienceUpdateSchema,
  educationCreateSchema,
  educationUpdateSchema,
  skillCreateSchema,
  skillUpdateSchema,
  profileUpdateSchema,
  profileLanguageSchema,
  creativeCreateSchema,
  creativeUpdateSchema,
  bookingUpdateSchema,
  availabilityUpdateSchema,
  knowledgeCreateSchema,
  knowledgeUpdateSchema,
  mediaUpdateSchema,
  asset3DCreateSchema,
  asset3DUpdateSchema,
  asset3DReorderSchema,
  trackCreateSchema,
  trackUpdateSchema,
  trackReorderSchema,
  workCreateSchema,
  workUpdateSchema,
  workReorderSchema,
  workPublishSchema,
  analyticsRangeQuerySchema,
} from '../validators/schemas.js';
import * as admin from '../controllers/admin.controller.js';
import * as analytics from '../controllers/analytics.controller.js';

const router = Router();

router.use(requireAuth, requireOwner, verifyAdminOrigin);

router.get('/overview', admin.overview);

// Google Analytics 4
router.get('/analytics/summary', validate({ query: analyticsRangeQuerySchema }), analytics.summary);
router.get(
  '/analytics/timeseries',
  validate({ query: analyticsRangeQuerySchema }),
  analytics.timeseries
);
router.get(
  '/analytics/top-pages',
  validate({ query: analyticsRangeQuerySchema }),
  analytics.topPages
);
router.get(
  '/analytics/countries',
  validate({ query: analyticsRangeQuerySchema }),
  analytics.countries
);
router.get('/analytics/realtime', analytics.realtime);

// Projects
router.get('/projects', admin.projects.list);
router.get('/projects/:id', validate({ params: idParamsSchema }), admin.projects.getById);
router.post('/projects', validate({ body: projectCreateSchema }), admin.projects.create);
router.patch(
  '/projects/:id',
  validate({ params: idParamsSchema, body: projectUpdateSchema }),
  admin.projects.update
);
router.delete('/projects/:id', validate({ params: idParamsSchema }), admin.projects.remove);

// Experiences
router.get('/experiences', admin.experiences.list);
router.post('/experiences', validate({ body: experienceCreateSchema }), admin.experiences.create);
router.patch(
  '/experiences/:id',
  validate({ params: idParamsSchema, body: experienceUpdateSchema }),
  admin.experiences.update
);
router.delete('/experiences/:id', validate({ params: idParamsSchema }), admin.experiences.remove);

// Education
router.get('/education', admin.education.list);
router.post('/education', validate({ body: educationCreateSchema }), admin.education.create);
router.patch(
  '/education/:id',
  validate({ params: idParamsSchema, body: educationUpdateSchema }),
  admin.education.update
);
router.delete('/education/:id', validate({ params: idParamsSchema }), admin.education.remove);

// Skills
router.get('/skills', admin.skills.list);
router.post('/skills', validate({ body: skillCreateSchema }), admin.skills.create);
router.patch(
  '/skills/:id',
  validate({ params: idParamsSchema, body: skillUpdateSchema }),
  admin.skills.update
);
router.delete('/skills/:id', validate({ params: idParamsSchema }), admin.skills.remove);

// Profile singleton
router.get('/profile', admin.profile.get);
router.put('/profile', validate({ body: profileUpdateSchema }), admin.profile.put);
router.patch('/profile/language', validate({ body: profileLanguageSchema }), admin.profile.setLanguage);
router.post('/profile/cv', uploadSinglePdf, admin.profile.uploadCv);
router.delete('/profile/cv', admin.profile.removeCv);

// Creative items
router.get('/creative', admin.creative.list);
router.post('/creative', validate({ body: creativeCreateSchema }), admin.creative.create);
router.patch(
  '/creative/:id',
  validate({ params: idParamsSchema, body: creativeUpdateSchema }),
  admin.creative.update
);
router.delete('/creative/:id', validate({ params: idParamsSchema }), admin.creative.remove);

// Bookings
router.get('/bookings', admin.bookings.list);
router.patch(
  '/bookings/:id',
  validate({ params: idParamsSchema, body: bookingUpdateSchema }),
  admin.bookings.update
);
router.delete('/bookings/:id', validate({ params: idParamsSchema }), admin.bookings.remove);

// Availability singleton
router.get('/availability', admin.availability.get);
router.put('/availability', validate({ body: availabilityUpdateSchema }), admin.availability.put);

// Chatbot Knowledge
router.get('/knowledge', admin.knowledge.list);
router.post('/knowledge', validate({ body: knowledgeCreateSchema }), admin.knowledge.create);
router.patch(
  '/knowledge/:id',
  validate({ params: idParamsSchema, body: knowledgeUpdateSchema }),
  admin.knowledge.update
);
router.delete('/knowledge/:id', validate({ params: idParamsSchema }), admin.knowledge.remove);

// Chatbot Sessions & Logs
router.get('/chat-sessions', admin.chatSessions.list);
router.get('/chat-sessions/:sessionId', admin.chatSessions.detail);
router.delete('/chat-sessions/:sessionId', admin.chatSessions.remove);
router.delete('/chat-sessions', admin.chatSessions.bulkRemove);

// Media library
router.get('/media', admin.media.list);
router.post('/media', uploadSingleImage, admin.media.upload);
router.patch(
  '/media/:id',
  validate({ params: idParamsSchema, body: mediaUpdateSchema }),
  admin.media.update
);
router.delete('/media/:id', validate({ params: idParamsSchema }), admin.media.remove);

// 3D Assets
router.get('/assets-3d', admin.assets3D.list);
router.post('/assets-3d', validate({ body: asset3DCreateSchema }), admin.assets3D.create);
router.patch(
  '/assets-3d/reorder',
  validate({ body: asset3DReorderSchema }),
  admin.assets3D.reorder
);
router.put(
  '/assets-3d/:id',
  validate({ params: idParamsSchema, body: asset3DUpdateSchema }),
  admin.assets3D.update
);
router.patch(
  '/assets-3d/:id',
  validate({ params: idParamsSchema, body: asset3DUpdateSchema }),
  admin.assets3D.update
);
router.post(
  '/assets-3d/:id/glb',
  validate({ params: idParamsSchema }),
  uploadSingleGlb,
  admin.assets3D.uploadGlb
);
router.post(
  '/assets-3d/:id/poster',
  validate({ params: idParamsSchema }),
  uploadSingleImage,
  admin.assets3D.uploadPoster
);
router.delete('/assets-3d/:id', validate({ params: idParamsSchema }), admin.assets3D.remove);

// Work Music Tracks
router.get('/tracks', admin.tracks.list);
router.post('/tracks', validate({ body: trackCreateSchema }), admin.tracks.create);
router.patch('/tracks/reorder', validate({ body: trackReorderSchema }), admin.tracks.reorder);
router.patch(
  '/tracks/:id',
  validate({ params: idParamsSchema, body: trackUpdateSchema }),
  admin.tracks.update
);
router.post(
  '/tracks/:id/audio',
  validate({ params: idParamsSchema }),
  uploadSingleMp3,
  admin.tracks.uploadAudio
);
router.post(
  '/tracks/:id/thumbnail',
  validate({ params: idParamsSchema }),
  uploadTrackThumbnail,
  admin.tracks.uploadThumbnail
);
router.delete('/tracks/:id', validate({ params: idParamsSchema }), admin.tracks.remove);

// Works (Infinite Slider + Landing Latest Works)
router.get('/works', admin.works.list);
router.post('/works', validate({ body: workCreateSchema }), admin.works.create);
router.patch('/works/reorder', validate({ body: workReorderSchema }), admin.works.reorder);
router.post('/works/upload', uploadWorkImage, admin.works.upload);
router.put(
  '/works/:id',
  validate({ params: idParamsSchema, body: workUpdateSchema }),
  admin.works.update
);
router.patch(
  '/works/:id/publish',
  validate({ params: idParamsSchema, body: workPublishSchema }),
  admin.works.publish
);
router.delete('/works/:id', validate({ params: idParamsSchema }), admin.works.remove);

export default router;
