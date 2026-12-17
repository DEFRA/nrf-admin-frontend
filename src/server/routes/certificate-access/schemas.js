import Joi from 'joi'

import { emailInputField } from '#/server/common/validation/email-input-field.js'

export const addFormPayloadSchema = Joi.object({
  email: emailInputField
})
