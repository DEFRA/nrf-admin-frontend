import { emailSchema } from '@defra/nrf-library'

import { ALLOWED_EMAIL_DOMAINS } from './constants.js'

/**
 * @typedef {object} AddFormErrors
 * @property {string} [email]
 */

const domainList = ALLOWED_EMAIL_DOMAINS.join(', ')

/**
 * @param {string} rawEmail As submitted
 * @returns {{ value?: string, error?: string }} The email with no surrounding spaces
 */
export function validateStaffEmail(rawEmail) {
  if (!rawEmail) {
    return { error: 'Enter an email address' }
  }
  const { error, value } = emailSchema.validate(rawEmail)
  if (error) {
    return {
      error:
        'Enter an email address in the correct format, like name@defra.gov.uk'
    }
  }
  const lower = value.toLowerCase()
  if (!ALLOWED_EMAIL_DOMAINS.some((domain) => lower.endsWith(domain))) {
    return { error: `Enter an email address ending in ${domainList}` }
  }
  return { value }
}
