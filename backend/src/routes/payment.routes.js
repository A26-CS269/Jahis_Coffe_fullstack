import { Router } from 'express';
import {
  createSnap,
  handleWebhook,
  syncPaymentStatus,
} from '../controllers/payment.controller.js';
import { authenticate } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  createSnapSchema,
  midtransWebhookSchema,
  syncPaymentParamSchema,
} from '../validators/payment.validator.js';

const router = Router();

router.post(
  '/snap',
  authenticate,
  validate(createSnapSchema, 'body'),
  createSnap
);

router.post(
  '/webhook',
  validate(midtransWebhookSchema, 'body'),
  handleWebhook
);

router.post(
  '/:orderId/sync',
  authenticate,
  validate(syncPaymentParamSchema, 'params'),
  syncPaymentStatus
);

export default router;
