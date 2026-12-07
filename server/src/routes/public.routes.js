import { Router } from 'express';
import { chatLimiter, submissionLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import {
  slugParamsSchema,
  availabilityQuerySchema,
  bookingCreateSchema,
  contactCreateSchema,
  chatRequestSchema,
} from '../validators/schemas.js';
import * as publicController from '../controllers/public.controller.js';
import * as chatController from '../controllers/chat.controller.js';

const router = Router();

router.get('/profile', publicController.getProfile);
router.get('/projects', publicController.listProjects);
router.get('/projects/:slug', validate({ params: slugParamsSchema }), publicController.getProjectBySlug);
router.get('/experiences', publicController.listExperiences);
router.get('/education', publicController.listEducation);
router.get('/skills', publicController.listSkills);
router.get('/creative', publicController.listCreative);
router.get('/availability', validate({ query: availabilityQuerySchema }), publicController.getAvailability);
router.post('/bookings', submissionLimiter, validate({ body: bookingCreateSchema }), publicController.postBooking);
router.post('/contact', submissionLimiter, validate({ body: contactCreateSchema }), publicController.postContact);
router.post('/chat', chatLimiter, validate({ body: chatRequestSchema }), chatController.postChat);

export default router;
