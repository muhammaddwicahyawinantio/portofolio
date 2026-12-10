import { Router } from 'express';
import mongoose from 'mongoose';
import authRoutes from './auth.routes.js';
import publicRoutes from './public.routes.js';
import adminRoutes from './admin.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  const dbState = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  res.status(200).json({
    data: {
      status: 'ok',
      db: dbState,
      uptime: Math.round(process.uptime() * 10) / 10,
    },
    error: null,
  });
});

router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/', publicRoutes);

export default router;
