import Joi from 'joi';

export const createOrderSchema = Joi.object({
  customer_name: Joi.string().trim().min(2).max(120).required(),
  table_number: Joi.string().trim().min(1).max(24).required(),
  notes: Joi.string().trim().max(500).allow('').default(''),
  payment_method: Joi.string().valid('qris', 'cashier').default('qris'),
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
  codes: Joi.string().trim().max(1000).optional().allow(''),
  status: Joi.string()
    .valid('pending_payment', 'preparing', 'ready', 'completed', 'cancelled')
    .optional(),
});
