import Joi from 'joi';

export const createSnapSchema = Joi.object({
  order_id: Joi.string().uuid().required(),
});

export const syncPaymentParamSchema = Joi.object({
  orderId: Joi.string().uuid().required(),
});

export const midtransWebhookSchema = Joi.object({
  order_id: Joi.string().trim().required(),
  status_code: Joi.string().trim().required(),
  gross_amount: Joi.string().trim().required(),
  signature_key: Joi.string().trim().required(),
  transaction_status: Joi.string().trim().required(),
  fraud_status: Joi.string().trim().optional().allow(''),
  transaction_id: Joi.string().trim().optional().allow(''),
  payment_type: Joi.string().trim().optional().allow(''),
}).unknown(true);

const base64ImageRule = Joi.string()
  .trim()
  .max(4_200_000)
  .pattern(/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=\s]+$/);

export const uploadQrisImageSchema = Joi.object({
  data_url: base64ImageRule.required().messages({
    'string.pattern.base':
      'Format gambar QRIS tidak didukung. Gunakan file JPG, PNG, atau WebP.',
    'string.max': 'Ukuran gambar QRIS terlalu besar (maksimal 2,5 MB).',
    'any.required': 'Data gambar QRIS wajib dikirim.',
  }),
  merchant_name: Joi.string().trim().max(100).allow('').optional(),
});

export const updateQrisModeSchema = Joi.object({
  mode: Joi.string().valid('static', 'auto').required(),
  merchant_name: Joi.string().trim().max(100).allow('').optional(),
});

export const confirmStaticQrisSchema = Joi.object({
  proof_data_url: base64ImageRule.allow('', null).optional().messages({
    'string.pattern.base':
      'Format bukti bayar harus berupa gambar JPG, PNG, atau WebP.',
    'string.max': 'Ukuran gambar bukti bayar terlalu besar (maksimal 2,5 MB).',
  }),
});
