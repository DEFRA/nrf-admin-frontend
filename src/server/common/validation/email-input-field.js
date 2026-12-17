import Joi from 'joi'

// Above the 254 characters an email address may have, so one that is too long
// reaches the form's own message instead of a 400 page
const MAX_EMAIL_INPUT_LENGTH = 300

/** An email address as typed into a form, before the form checks it */
export const emailInputField = Joi.string()
  .trim()
  .max(MAX_EMAIL_INPUT_LENGTH)
  .allow('')
  .default('')
