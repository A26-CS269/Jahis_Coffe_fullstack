import Joi from 'joi';

export const listMenuQuerySchema = Joi.object({
  category: Joi.string().trim().max(80).optional().allow(''),
  search: Joi.string().trim().max(100).optional().allow(''),
  favorite: Joi.boolean().optional(),
  include_unavailable: Joi.boolean().optional(),
});

export const productIdParamSchema = Joi.object({
  id: Joi.string().uuid().required(),
});

export const updateAvailabilitySchema = Joi.object({
  is_available: Joi.boolean().required(),
});
