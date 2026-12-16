import { Router } from 'express';
import { query } from '../config/db.js';
import { env } from '../config/env.js';
import { isMidtransConfigured } from '../config/midtrans.js';
import aiRoutes from './ai.routes.js';
import authRoutes from './auth.routes.js';
import menuRoutes from './menu.routes.js';
import orderRoutes from './order.routes.js';
import paymentRoutes from './payment.routes.js';
import storeRoutes from './store.routes.js';

const router = Router();

router.get('/health', async (_req, res) => {
  let database = 'ok';
  try {
    await query('SELECT 1');
  } catch {
    database = 'disconnected';
  }

  res.json({
    success: true,
    status: database === 'ok' ? 'ok' : 'degraded',
    service: 'jahiscoffee-api',
    database,
    midtrans_configured: isMidtransConfigured(),
    ai_integrated: Boolean(env.chatbotApiUrl && env.forecastApiUrl),
  });
});

router.use('/auth', authRoutes);
router.use('/menu', menuRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);
router.use('/ai', aiRoutes);
router.use('/store', storeRoutes);

export default router;
