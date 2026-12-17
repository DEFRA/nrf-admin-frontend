import { emailSchema } from '@defra/nrf-library'

import { validateJiraTicket } from '#/server/common/helpers/jira-ticket.js'
import { toErrors } from '#/server/common/helpers/to-errors.js'
import {
  MAX_REQUESTOR_LENGTH,
  validateRequestor
} from '#/server/common/helpers/validate-requestor.js'

/**
 * A field check: the cleaned-up value, or the message that says what is wrong.
 * @typedef {{ value?: string, error?: string }} FieldCheck
 */

/**
 * The details of the request behind a change to the list.
 * @typedef {object} RequestDetails
 * @property {string} requestor Name of the person who asked for the change
 * @property {string} jiraTicket Jira ticket of the request, in upper case
 */

/**
 * What the add form gives once every field has passed.
 * @typedef {{ email: string } & RequestDetails } AddFormValue
 */

/**
 * @typedef {object} AddFormErrors
 * @property {string} [email]
 * @property {string} [requestor]
 * @property {string} [jiraTicket]
 */

/** @typedef {Omit<AddFormErrors, 'email'>} RemoveFormErrors */

/**
 * @param {string} rawEmail As submitted
 * @returns {FieldCheck} The email address with no surrounding spaces
 */
export function validatePrivateBetaUserEmail(rawEmail) {
  if (!rawEmail) {
    return { error: 'Enter an email address' }
  }
  const { error, value } = emailSchema.validate(rawEmail)
  return error
    ? {
        error:
          'Enter an email address in the correct format, like name@example.com'
      }
    : { value }
}

/**
 * Checks who asked for the change and its Jira ticket.
 *
 * @param {object} params
 * @param {Record<string, string>} params.payload Validated by the form's schema
 */
const validateRequest = ({ payload }) => ({
  requestor: validateRequestor({
    rawRequestor: payload.requestor,
    maxLength: MAX_REQUESTOR_LENGTH
  }),
  jiraTicket: validateJiraTicket(payload.jiraTicket)
})

/**
 * @param {{ requestor: FieldCheck, jiraTicket: FieldCheck }} checks What the two request checks gave
 * @returns {RequestDetails}
 */
const requestDetailsOf = ({ requestor, jiraTicket }) => ({
  requestor: requestor.value,
  jiraTicket: jiraTicket.value
})

/**
 * Checks every field of the add form.
 *
 * @param {object} params
 * @param {Record<string, string>} params.payload Validated by addFormPayloadSchema
 * @returns {{ errors: AddFormErrors, value?: AddFormValue }}
 */
export function validateAddForm({ payload }) {
  const email = validatePrivateBetaUserEmail(payload.email)
  const request = validateRequest({ payload })
  const errors = toErrors({ email, ...request })

  if (Object.keys(errors).length > 0) {
    return { errors }
  }
  return { errors, value: { email: email.value, ...requestDetailsOf(request) } }
}

/**
 * Checks every field of the remove form.
 *
 * @param {object} params
 * @param {Record<string, string>} params.payload Validated by removeFormPayloadSchema
 * @returns {{ errors: RemoveFormErrors, value?: RequestDetails }}
 */
export function validateRemoveForm({ payload }) {
  const request = validateRequest({ payload })
  const errors = toErrors(request)

  if (Object.keys(errors).length > 0) {
    return { errors }
  }
  return { errors, value: requestDetailsOf(request) }
}
