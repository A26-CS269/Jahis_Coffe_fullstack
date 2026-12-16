import { Router } from 'express';
import {
  getStoreStatus,
  updateStoreStatus,
} from '../controllers/store.controller.js';
import { authenticate, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { updateStoreStatusSchema } from '../validators/store.validator.js';

const router = Router();

router.get('/status', getStoreStatus);

router.patch(
  '/status',
  authenticate,
  requireRole('cashier', 'admin'),
  validate(updateStoreStatusSchema, 'body'),
  updateStoreStatus
);

export default router;
