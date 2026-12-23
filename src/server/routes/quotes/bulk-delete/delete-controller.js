import { statusCodes } from '#/server/common/constants/status-codes.js'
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
    return 'quotes-delete-failed'
  }

  if (committed === 0) {
    return 'quotes-delete-not-eligible'
  }

  return committed === failed
    ? 'quotes-delete-committed'
    : 'quotes-delete-blocked'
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
          `/?notification=quotes-delete-partial&deletedCount=${outcome.deleted}&totalCount=${references.length}`
        )
        .code(statusCodes.redirectAfterPost)
    }

    return h
      .redirect(
        `/?notification=quotes-deleted&deletedCount=${references.length}`
      )
      .code(statusCodes.redirectAfterPost)
  }
}
