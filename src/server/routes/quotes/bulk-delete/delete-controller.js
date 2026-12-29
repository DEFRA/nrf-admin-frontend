import { statusCodes } from '#/server/common/constants/status-codes.js'
import { homeNotifications } from '../../home/notifications.js'
import { deleteQuotes } from './bulk-delete-quote.js'
import { refusedByRuleNotification } from './refused-by-rule.js'
import { referencesPayloadSchema } from './schemas.js'

/**
 * The list page's banner for a bulk delete that deleted nothing: the rules'
 * banner when they refused every quote, and a failure otherwise.
 * @param {import('./bulk-delete-quote.js').BulkDeleteOutcome} outcome - what the bulk delete reports
 * @returns {string} the banner's notification key
 */
const nothingDeletedNotification = ({
  notEligible,
  failed,
  committed,
  unknown
}) =>
  notEligible === failed
    ? refusedByRuleNotification({
        committed,
        refused: failed - unknown,
        whenNoneCommitted: homeNotifications.quotesDeleteNotEligible
      })
    : homeNotifications.quotesDeleteFailed

export const bulkDeleteController = {
  options: {
    validate: {
      payload: referencesPayloadSchema
    }
  },
  async handler(request, h) {
    const references = request.payload.references
    const outcome = await deleteQuotes(references)

    if (outcome.deleted === 0) {
      return h
        .redirect(`/?notification=${nothingDeletedNotification(outcome)}`)
        .code(statusCodes.redirectAfterPost)
    }

    if (outcome.failed > 0) {
      return h
        .redirect(
          `/?notification=${homeNotifications.quotesDeletePartial}&deletedCount=${outcome.deleted}&totalCount=${references.length}`
        )
        .code(statusCodes.redirectAfterPost)
    }

    return h
      .redirect(
        `/?notification=${homeNotifications.quotesDeleted}&deletedCount=${references.length}`
      )
      .code(statusCodes.redirectAfterPost)
  }
}
