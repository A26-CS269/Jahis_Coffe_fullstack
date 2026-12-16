import { Router } from 'express';
import {
  confirmStaticQrisPayment,
  createSnap,
  deleteQrisImage,
  getQrisConfig,
  handleWebhook,
  syncPaymentStatus,
  updateQrisMode,
  uploadQrisImage,
} from '../controllers/payment.controller.js';
import {
  authenticate,
  optionalAuthenticate,
  requireRole,
} from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  confirmStaticQrisSchema,
  createSnapSchema,
  midtransWebhookSchema,
  syncPaymentParamSchema,
  updateQrisModeSchema,
  uploadQrisImageSchema,
} from '../validators/payment.validator.js';

const router = Router();

router.get('/qris-config', optionalAuthenticate, getQrisConfig);

router.patch(
  '/qris-mode',
  authenticate,
  requireRole('cashier', 'admin'),
  validate(updateQrisModeSchema, 'body'),
  updateQrisMode
);

router.post(
  '/qris-image',
  authenticate,
  requireRole('cashier', 'admin'),
  validate(uploadQrisImageSchema, 'body'),
  uploadQrisImage
);

router.delete(
  '/qris-image',
  authenticate,
  requireRole('cashier', 'admin'),
  deleteQrisImage
);

router.post(
  '/:orderId/confirm-static',
  authenticate,
  validate(syncPaymentParamSchema, 'params'),
  validate(confirmStaticQrisSchema, 'body'),
  confirmStaticQrisPayment
);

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
