import { config } from '#/config/config.js'
import { matchesEmailPattern } from '#/server/common/helpers/matches-email-pattern.js'
import { validateEmail } from '#/server/common/helpers/validate-email.js'

/**
 * @typedef {object} AddFormErrors
 * @property {string} [email]
 */

/**
 * @returns {string[]} Email addresses or @domain suffixes that may be given access, with blank entries dropped
 */
const allowedEmails = () =>
  config
    .get('certificateAccess.allowedEmails')
    .map((pattern) => pattern.trim())
    .filter(Boolean)

/**
 * @returns {string} The allowed emails as a list for users to read, like "a, b or c"
 */
export const allowedEmailsText = () =>
  new Intl.ListFormat('en-GB', { type: 'disjunction' }).format(allowedEmails())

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

  if (!matchesEmailPattern({ email: email.value, patterns: allowedEmails() })) {
    return { error: `Enter an email address ending in ${allowedEmailsText()}` }
  }
  return email
}
