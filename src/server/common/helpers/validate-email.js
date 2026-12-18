import { emailSchema } from '@defra/nrf-library'

/**
 * Checks an email address as typed into a form, in the form's own words.
 *
 * @param {object} params
 * @param {string} params.rawEmail As submitted
 * @param {string} params.missingMessage When nothing was typed
 * @param {string} params.formatMessage When it is not an email address
 * @returns {{ value?: string, error?: string }} The email address with no surrounding spaces
 */
export function validateEmail({ rawEmail, missingMessage, formatMessage }) {
  if (!rawEmail) {
    return { error: missingMessage }
  }
  const { error, value } = emailSchema.validate(rawEmail)
  return error ? { error: formatMessage } : { value }
}
