import { Router } from 'express';
import {
  createOrder,
  getSalesRecap,
  listOrders,
  updateOrderStatus,
} from '../controllers/order.controller.js';
import {
  authenticate,
  requireRole,
} from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  createOrderSchema,
  listOrdersQuerySchema,
  orderIdParamSchema,
  recapQuerySchema,
  updateOrderStatusSchema,
} from '../validators/order.validator.js';

const router = Router();

router.post(
  '/',
  authenticate,
  validate(createOrderSchema, 'body'),
  createOrder
);

router.get(
  '/recap',
  authenticate,
  requireRole('cashier', 'admin'),
  validate(recapQuerySchema, 'query'),
  getSalesRecap
);

router.get(
  '/',
  authenticate,
  validate(listOrdersQuerySchema, 'query'),
  listOrders
);

router.patch(
  '/:id/status',
  authenticate,
  requireRole('cashier', 'admin'),
  validate(orderIdParamSchema, 'params'),
  validate(updateOrderStatusSchema, 'body'),
  updateOrderStatus
);

export default router;
