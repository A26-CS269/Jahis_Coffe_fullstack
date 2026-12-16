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
