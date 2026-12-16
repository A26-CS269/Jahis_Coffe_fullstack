import { Router } from 'express';
import {
  chatWithBarista,
  getAiHealth,
  getSalesForecast,
} from '../controllers/ai.controller.js';
import { optionalAuthenticate } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  aiChatSchema,
  aiForecastQuerySchema,
} from '../validators/ai.validator.js';

const router = Router();

router.get('/health', getAiHealth);

router.post(
  '/chat',
  optionalAuthenticate,
  validate(aiChatSchema, 'body'),
  chatWithBarista
);

router.get(
  '/forecast',
  optionalAuthenticate,
  validate(aiForecastQuerySchema, 'query'),
  getSalesForecast
);

export default router;
