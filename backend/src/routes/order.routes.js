import { Router } from 'express';
import {
  createOrder,
  listOrders,
  updateOrderStatus,
} from '../controllers/order.controller.js';
import {
  authenticate,
  optionalAuthenticate,
  requireRole,
} from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  createOrderSchema,
  listOrdersQuerySchema,
  orderIdParamSchema,
  updateOrderStatusSchema,
} from '../validators/order.validator.js';

const router = Router();

router.post(
  '/',
  optionalAuthenticate,
  validate(createOrderSchema, 'body'),
  createOrder
);

router.get(
  '/',
  optionalAuthenticate,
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
