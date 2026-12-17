import Joi from 'joi';

export const createOrderSchema = Joi.object({
  customer_name: Joi.string().trim().min(2).max(120).optional(),
  notes: Joi.string().trim().max(500).allow('').default(''),
  payment_method: Joi.string().valid('qris', 'cashier').default('qris'),
  cash_received: Joi.number()
    .integer()
    .min(0)
    .max(100_000_000)
    .allow(null)
    .optional(),
  items: Joi.array()
    .items(
      Joi.object({
        product_id: Joi.string().uuid().required(),
        quantity: Joi.number().integer().min(1).max(99).required(),
      })
    )
    .min(1)
    .max(50)
    .required(),
});

export const orderIdParamSchema = Joi.object({
  id: Joi.string().uuid().required(),
});

export const updateOrderStatusSchema = Joi.object({
  status: Joi.string()
    .valid('pending_payment', 'preparing', 'ready', 'completed', 'cancelled')
    .required(),
});

export const listOrdersQuerySchema = Joi.object({
  status: Joi.string()
    .valid('pending_payment', 'preparing', 'ready', 'completed', 'cancelled')
    .optional(),
});

export const recapQuerySchema = Joi.object({
  date: Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  month: Joi.string()
    .pattern(/^\d{4}-\d{2}$/)
    .optional(),
});
