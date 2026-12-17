import Joi from 'joi';

export const updateStoreStatusSchema = Joi.object({
  mode: Joi.string()
    .valid('auto', 'open', 'prayer_break', 'closed')
    .required()
    .messages({
      'any.only': 'Mode status toko harus berupa auto, open, prayer_break, atau closed',
      'any.required': 'Mode status toko wajib dipilih',
    }),
  custom_note: Joi.string().trim().max(180).allow('', null).default(''),
});

export const createCafePhotoSchema = Joi.object({
  data_url: Joi.string()
    .trim()
    .max(4_200_000)
    .pattern(/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=\s]+$/)
    .allow('', null)
    .optional()
    .messages({
      'string.pattern.base':
        'Format foto tidak didukung. Gunakan file JPG, PNG, atau WebP.',
      'string.max': 'Ukuran foto terlalu besar (maksimal 2,5 MB).',
    }),
  image_url: Joi.string()
    .trim()
    .uri({ scheme: ['http', 'https'] })
    .max(2048)
    .allow('', null)
    .optional()
    .messages({
      'string.uri': 'Link foto harus diawali http:// atau https://',
    }),
  caption: Joi.string().trim().max(140).allow('', null).default(''),
  tag: Joi.string().trim().max(48).allow('', null).default('Suasana Kafe'),
  is_featured: Joi.boolean().default(false),
});

export const updateCafePhotoSchema = Joi.object({
  caption: Joi.string().trim().max(140).allow('', null).optional(),
  tag: Joi.string().trim().max(48).allow('', null).optional(),
  is_featured: Joi.boolean().optional(),
});

export const cafePhotoIdParamSchema = Joi.object({
  photoId: Joi.string().trim().min(3).max(80).required(),
});
