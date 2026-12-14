import Joi from 'joi'

const MAX_EMAIL_INPUT_LENGTH = 300

export const idParamSchema = Joi.object({
  id: Joi.number().integer().positive().required()
})

export const addFormPayloadSchema = Joi.object({
  email: Joi.string().trim().max(MAX_EMAIL_INPUT_LENGTH).allow('').default('')
})
