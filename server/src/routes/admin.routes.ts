import { Router } from 'express';
import { requireAuth, verifyAdminOrigin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadSingleImage } from '../middleware/upload.js';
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
  creativeCreateSchema,
  creativeUpdateSchema,
  messageUpdateSchema,
  bookingUpdateSchema,
  availabilityUpdateSchema,
  knowledgeCreateSchema,
  knowledgeUpdateSchema,
  mediaUpdateSchema,
} from '../validators/schemas.js';
import * as admin from '../controllers/admin.controller.js';

const router = Router();

router.use(requireAuth, verifyAdminOrigin);

router.get('/overview', admin.overview);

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

// Creative items
router.get('/creative', admin.creative.list);
router.post('/creative', validate({ body: creativeCreateSchema }), admin.creative.create);
router.patch(
  '/creative/:id',
  validate({ params: idParamsSchema, body: creativeUpdateSchema }),
  admin.creative.update
);
router.delete('/creative/:id', validate({ params: idParamsSchema }), admin.creative.remove);

// Messages inbox
router.get('/messages', admin.messages.list);
router.patch(
  '/messages/:id',
  validate({ params: idParamsSchema, body: messageUpdateSchema }),
  admin.messages.update
);
router.delete('/messages/:id', validate({ params: idParamsSchema }), admin.messages.remove);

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

// Chatbot Logs
router.get('/chatlogs', admin.chatlogs.list);
router.delete('/chatlogs/:id', validate({ params: idParamsSchema }), admin.chatlogs.remove);
router.delete('/chatlogs', admin.chatlogs.bulkRemove);

// Media library
router.get('/media', admin.media.list);
router.post('/media', uploadSingleImage, admin.media.upload);
router.patch(
  '/media/:id',
  validate({ params: idParamsSchema, body: mediaUpdateSchema }),
  admin.media.update
);
router.delete('/media/:id', validate({ params: idParamsSchema }), admin.media.remove);

export default router;
