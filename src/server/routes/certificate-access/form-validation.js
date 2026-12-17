import { validateEmail } from '#/server/common/helpers/validate-email.js'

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
  const email = validateEmail({
    rawEmail,
    missingMessage: 'Enter an email address',
    formatMessage:
      'Enter an email address in the correct format, like name@defra.gov.uk'
  })
  if (email.error) {
    return email
  }

  const lower = email.value.toLowerCase()
  if (!ALLOWED_EMAIL_DOMAINS.some((domain) => lower.endsWith(domain))) {
    return { error: `Enter an email address ending in ${domainList}` }
  }
  return email
}
