import { Router } from 'express';
import {
  getCategories,
  getProducts,
  updateProductAvailability,
} from '../controllers/menu.controller.js';
import {
  authenticate,
  optionalAuthenticate,
  requireRole,
} from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  listMenuQuerySchema,
  productIdParamSchema,
  updateAvailabilitySchema,
} from '../validators/menu.validator.js';

const router = Router();

router.get('/categories', getCategories);
router.get(
  '/products',
  optionalAuthenticate,
  validate(listMenuQuerySchema, 'query'),
  getProducts
);
router.patch(
  '/products/:id/availability',
  authenticate,
  requireRole('cashier', 'admin'),
  validate(productIdParamSchema, 'params'),
  validate(updateAvailabilitySchema, 'body'),
  updateProductAvailability
);

export default router;
