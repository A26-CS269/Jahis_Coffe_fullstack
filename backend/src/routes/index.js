import { Router } from 'express';
import { query } from '../config/db.js';
import { isMidtransConfigured } from '../config/midtrans.js';
import authRoutes from './auth.routes.js';
import menuRoutes from './menu.routes.js';
import orderRoutes from './order.routes.js';
import paymentRoutes from './payment.routes.js';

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
  });
});

router.use('/auth', authRoutes);
router.use('/menu', menuRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);

export default router;
