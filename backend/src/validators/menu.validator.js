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

export const createProductSchema = Joi.object({
  category_id: Joi.string().uuid().required(),
  name: Joi.string().trim().min(2).max(140).required(),
  slug: Joi.string().trim().lowercase().pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(140).required(),
  description: Joi.string().trim().max(500).allow('').default(''),
  price: Joi.number().integer().min(0).max(1000000).required(),
  image_url: Joi.string().trim().uri().allow('', null).default(null),
  is_favorite: Joi.boolean().default(false),
  is_available: Joi.boolean().default(true),
});

export const updateProductSchema = createProductSchema.fork(
  ['category_id', 'name', 'slug', 'price'],
  (field) => field.optional()
);
