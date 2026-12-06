import { Router } from 'express';
import {
  createSnap,
  handleWebhook,
  syncPaymentStatus,
} from '../controllers/payment.controller.js';
import { optionalAuthenticate } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  createSnapSchema,
  midtransWebhookSchema,
  syncPaymentParamSchema,
} from '../validators/payment.validator.js';

const router = Router();

router.post(
  '/snap',
  optionalAuthenticate,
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
  optionalAuthenticate,
  validate(syncPaymentParamSchema, 'params'),
  syncPaymentStatus
);

export default router;
