import { statusCodes } from '#/server/common/constants/status-codes.js'
import { homeNotifications } from '../../home/notifications.js'
import { deleteQuotes } from './bulk-delete-quote.js'
import { referencesPayloadSchema } from './schemas.js'

/**
 * The list page's banner for a bulk delete that deleted nothing: the rule that
 * refused every quote when one did, a banner that names neither rule when
 * commitment certificates and the approved-address rule each refused some,
 * and a failure otherwise.
 * @param {import('./bulk-delete-quote.js').BulkDeleteOutcome} outcome - what the bulk delete reports
 * @returns {string} the banner's notification key
 */
const nothingDeletedNotification = ({ notEligible, failed, committed }) => {
  if (notEligible !== failed) {
    return homeNotifications.quotesDeleteFailed
  }

  if (committed === 0) {
    return homeNotifications.quotesDeleteNotEligible
  }

  return committed === failed
    ? homeNotifications.quotesDeleteCommitted
    : homeNotifications.quotesDeleteBlocked
}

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
