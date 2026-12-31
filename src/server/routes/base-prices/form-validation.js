import Joi from 'joi'
import { sanitizedText } from '@defra/nrf-library'

import { validateJiraTicket } from '#/server/common/helpers/jira-ticket.js'
import { toErrors } from '#/server/common/helpers/to-errors.js'
import {
  MAX_COMMENT_LENGTH,
  validateComment
} from '#/server/common/helpers/validate-comment.js'
import {
  MAX_REQUESTOR_LENGTH,
  validateRequestor
} from '#/server/common/helpers/validate-requestor.js'
import { validatePrice } from '#/server/common/helpers/validate-price.js'
import { validateFutureUkDateTime } from '#/server/common/helpers/validate-uk-date-time.js'
import { jiraTicketField } from '#/server/common/validation/jira-ticket-field.js'
import { requestorField } from '#/server/common/validation/requestor-field.js'

const MAX_PRICE_INPUT_LENGTH = 30
const MAX_DATE_PART_LENGTH = 10
const MAX_TIME_INPUT_LENGTH = 10
const TEXT_INPUT_HEADROOM = 4

// Generous shape limits only; the user-facing rules and messages are in
// validateBasePriceForm so every problem is reported on one page
const field = (max) => Joi.string().trim().max(max).allow('').default('')

export const basePriceFormPayloadSchema = Joi.object({
  basePrice: field(MAX_PRICE_INPUT_LENGTH),
  'effectiveFrom-day': field(MAX_DATE_PART_LENGTH),
  'effectiveFrom-month': field(MAX_DATE_PART_LENGTH),
  'effectiveFrom-year': field(MAX_DATE_PART_LENGTH),
  effectiveFromTime: field(MAX_TIME_INPUT_LENGTH),
  requestor: requestorField,
  jiraTicket: jiraTicketField,
  comment: sanitizedText(MAX_COMMENT_LENGTH * TEXT_INPUT_HEADROOM)
    .allow('')
    .default('')
})

/**
 * @typedef {object} BasePriceFormErrors
 * @property {string} [basePrice]
 * @property {string} [effectiveFrom]
 * @property {string} [effectiveFromTime]
 * @property {string} [requestor]
 * @property {string} [jiraTicket]
 * @property {string} [comment]
 */

/**
 * A valid form, ready to save.
 * @typedef {object} BasePriceFormValue
 * @property {number} basePrice
 * @property {string} effectiveFrom
 * @property {string} requestor
 * @property {string} jiraTicket
 * @property {string} comment
 */

/**
 * Checks every field of the add and change forms, entered in UK local time.
 *
 * @param {object} params
 * @param {Record<string, string>} params.payload Validated by basePriceFormPayloadSchema
 * @param {Date} params.now
 * @returns {{ errors: BasePriceFormErrors, value?: BasePriceFormValue }}
 */
export function validateBasePriceForm({ payload, now }) {
  const price = validatePrice({
    rawPrice: payload.basePrice,
    label: 'base price'
  })
  const effective = validateFutureUkDateTime({
    date: {
      day: payload['effectiveFrom-day'],
      month: payload['effectiveFrom-month'],
      year: payload['effectiveFrom-year']
    },
    time: payload.effectiveFromTime,
    now,
    subject: 'base price'
  })
  const requestor = validateRequestor({
    rawRequestor: payload.requestor,
    maxLength: MAX_REQUESTOR_LENGTH
  })
  const jiraTicket = validateJiraTicket(payload.jiraTicket)
  const comment = validateComment({
    rawComment: payload.comment,
    maxLength: MAX_COMMENT_LENGTH
  })

  const errors = toErrors({
    basePrice: price,
    effectiveFrom: { error: effective.dateError },
    effectiveFromTime: { error: effective.timeError },
    requestor,
    jiraTicket,
    comment
  })

  if (Object.keys(errors).length > 0) {
    return { errors }
  }
  return {
    errors,
    value: {
      basePrice: price.value,
      effectiveFrom: effective.value,
      requestor: requestor.value,
      jiraTicket: jiraTicket.value,
      comment: comment.value
    }
  }
}
