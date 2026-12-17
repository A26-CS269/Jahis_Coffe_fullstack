import { Router } from 'express';
import {
  addCafeGalleryPhoto,
  deleteCafeGalleryPhoto,
  getCafeGallery,
  getStoreStatus,
  updateCafeGalleryPhoto,
  updateStoreStatus,
} from '../controllers/store.controller.js';
import { authenticate, requireRole } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  cafePhotoIdParamSchema,
  createCafePhotoSchema,
  updateCafePhotoSchema,
  updateStoreStatusSchema,
} from '../validators/store.validator.js';

const router = Router();

router.get('/status', getStoreStatus);

router.patch(
  '/status',
  authenticate,
  requireRole('cashier', 'admin'),
  validate(updateStoreStatusSchema, 'body'),
  updateStoreStatus
);

router.get('/gallery', getCafeGallery);

router.post(
  '/gallery',
  authenticate,
  requireRole('cashier', 'admin'),
  validate(createCafePhotoSchema, 'body'),
  addCafeGalleryPhoto
);

router.patch(
  '/gallery/:photoId',
  authenticate,
  requireRole('cashier', 'admin'),
  validate(cafePhotoIdParamSchema, 'params'),
  validate(updateCafePhotoSchema, 'body'),
  updateCafeGalleryPhoto
);

router.delete(
  '/gallery/:photoId',
  authenticate,
  requireRole('cashier', 'admin'),
  validate(cafePhotoIdParamSchema, 'params'),
  deleteCafeGalleryPhoto
);

export default router;
