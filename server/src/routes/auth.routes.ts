import { Router } from 'express';
import { authLimiter } from '../middleware/rateLimit.js';
import { requireAuth, verifyAdminOrigin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginSchema } from '../validators/schemas.js';
import * as authController from '../controllers/auth.controller.js';

const router = Router();

router.post('/login', authLimiter, validate({ body: loginSchema }), authController.login);
router.post('/logout', requireAuth, verifyAdminOrigin, authController.logout);
router.get('/me', requireAuth, authController.me);

export default router;
