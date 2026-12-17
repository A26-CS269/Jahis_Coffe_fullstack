import Joi from 'joi';

const imageUrlValidator = Joi.string()
  .trim()
  .max(2048)
  .custom((value, helpers) => {
    if (
      value.startsWith('/uploads/menu/') ||
      value.startsWith('/api/uploads/menu/') ||
      value.startsWith('/images/menu/')
    ) {
      if (value.includes('..')) {
        return helpers.error('any.invalid');
      }
      return value;
    }

    try {
      const parsed = new URL(value);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return value;
      }
    } catch {
      // fall through
    }
    return helpers.error('string.uri');
  })
  .messages({
    'string.uri':
      'URL foto harus berupa tautan http/https atau foto unggahan menu yang valid',
    'any.invalid': 'Path foto menu tidak valid',
  });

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
  category_id: Joi.string().uuid().required().messages({
    'string.guid': 'Kategori menu wajib dipilih',
    'any.required': 'Kategori menu wajib dipilih',
  }),
  name: Joi.string().trim().min(2).max(140).required().messages({
    'string.min': 'Nama menu minimal 2 karakter',
    'string.empty': 'Nama menu wajib diisi',
    'any.required': 'Nama menu wajib diisi',
  }),
  slug: Joi.string()
    .trim()
    .lowercase()
    .pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(140)
    .required()
    .messages({
      'string.pattern.base':
        'Kode slug hanya boleh huruf kecil, angka, dan tanda hubung (-)',
      'string.empty': 'Kode slug menu wajib diisi',
    }),
  description: Joi.string().trim().max(500).allow('').default(''),
  price: Joi.number().integer().min(0).max(1000000).required().messages({
    'number.base': 'Harga menu harus berupa angka',
    'number.min': 'Harga menu tidak boleh negatif',
    'number.max': 'Harga menu maksimal Rp 1.000.000',
  }),
  image_url: imageUrlValidator.allow('', null).default(null),
  is_favorite: Joi.boolean().default(false),
  is_available: Joi.boolean().default(true),
});

export const updateProductSchema = createProductSchema.fork(
  ['category_id', 'name', 'slug', 'price'],
  (field) => field.optional()
);

export const uploadMenuImageSchema = Joi.object({
  data_url: Joi.string()
    .trim()
    .max(4_200_000)
    .pattern(/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=\s]+$/)
    .required()
    .messages({
      'string.pattern.base':
        'Format foto tidak didukung. Gunakan file JPG, PNG, atau WebP.',
      'string.max': 'Ukuran foto terlalu besar (maksimal 2,5 MB).',
      'any.required': 'Data foto wajib dikirim.',
    }),
  slug: Joi.string()
    .trim()
    .lowercase()
    .max(100)
    .allow('')
    .optional(),
});
