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
