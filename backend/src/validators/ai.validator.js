import Joi from 'joi';

export const aiChatSchema = Joi.object({
  message: Joi.string().trim().min(1).max(600).required().messages({
    'string.empty': 'Pesan pertanyaan tidak boleh kosong',
    'string.max': 'Pesan maksimal 600 karakter',
    'any.required': 'Pesan pertanyaan wajib diisi',
  }),
  history: Joi.array()
    .items(
      Joi.object({
        role: Joi.string().valid('user', 'assistant').required(),
        content: Joi.string().trim().min(1).max(4000).required(),
      })
    )
    .max(20)
    .default([]),
});

export const aiForecastQuerySchema = Joi.object({
  days: Joi.number().integer().min(1).max(30).default(7),
});
