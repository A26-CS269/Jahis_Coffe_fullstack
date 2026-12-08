import { Router } from 'express';
import {
  createProduct,
  deleteProduct,
  getCategories,
  getProducts,
  updateProduct,
  updateProductAvailability,
} from '../controllers/menu.controller.js';
import {
  authenticate,
  optionalAuthenticate,
  requireRole,
} from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  createProductSchema,
  listMenuQuerySchema,
  productIdParamSchema,
  updateAvailabilitySchema,
  updateProductSchema,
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
router.post(
  '/products',
  authenticate,
  requireRole('cashier', 'admin'),
  validate(createProductSchema, 'body'),
  createProduct
);
router.patch(
  '/products/:id',
  authenticate,
  requireRole('cashier', 'admin'),
  validate(productIdParamSchema, 'params'),
  validate(updateProductSchema, 'body'),
  updateProduct
);
router.delete(
  '/products/:id',
  authenticate,
  requireRole('cashier', 'admin'),
  validate(productIdParamSchema, 'params'),
  deleteProduct
);

export default router;
