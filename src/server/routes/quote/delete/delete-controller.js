import Joi from 'joi'

import { statusCodes } from '#/server/common/constants/status-codes.js'
import { deleteBlockReasons } from '#/server/common/helpers/can-delete-quote.js'
import { homeNotifications } from '../../home/notifications.js'
import { deleteQuote } from './delete-quote.js'
import { getQuote } from '../get-quote.js'
import { referenceParamSchema } from './schemas.js'

/**
 * The list page's banner for a quote this app refuses to delete.
 * @param {import('#/server/common/helpers/can-delete-quote.js').DeleteBlockReason | null | undefined} reason - why the quote cannot be deleted; undefined when the quote is unknown
 * @returns {string} the banner's notification key
 */
const blockedNotification = (reason) =>
  reason === deleteBlockReasons.commitmentCertificate
    ? homeNotifications.quoteDeleteCommitted
    : homeNotifications.quoteDeleteNotEligible

export const deleteQuoteController = {
  options: {
    validate: {
      params: referenceParamSchema,
      payload: Joi.object({})
    }
  },
  async handler(request, h) {
    const { reference } = request.params

    // Checked again before anything is sent, so a direct POST cannot bypass
    // the confirmation page's guard. A quote we cannot fetch fails safe.
    const fetched = await getQuote(reference)
    if (fetched.errorMessage) {
      return h
        .redirect(`/?notification=${homeNotifications.quoteDeleteError}`)
        .code(statusCodes.redirectAfterPost)
    }
    if (fetched.quote === null || !fetched.quote.deleteEligible) {
      return h
        .redirect(
          `/?notification=${blockedNotification(fetched.quote?.deleteBlockReason)}`
        )
        .code(statusCodes.redirectAfterPost)
    }

    const result = await deleteQuote(reference)

    if (result.statusCode === statusCodes.forbidden) {
      return h
        .redirect(`/?notification=${homeNotifications.quoteDeleteNotEligible}`)
        .code(statusCodes.redirectAfterPost)
    }

    // The quote was given a commitment certificate since it was read
    if (result.statusCode === statusCodes.conflict) {
      return h
        .redirect(`/?notification=${homeNotifications.quoteDeleteCommitted}`)
        .code(statusCodes.redirectAfterPost)
    }

    if (result.errorMessage) {
      return h
        .redirect(`/?notification=${homeNotifications.quoteDeleteError}`)
        .code(statusCodes.redirectAfterPost)
    }

    return h
      .redirect(
        `/?notification=${homeNotifications.quoteDeleted}&reference=${reference}`
      )
      .code(statusCodes.redirectAfterPost)
  }
}
