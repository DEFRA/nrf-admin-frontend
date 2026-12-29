import Boom from '@hapi/boom'

import { getQuotes } from '../../home/get-quotes.js'
import { homeNotifications } from '../../home/notifications.js'
import { countCommitted, refusedByRuleNotification } from './refused-by-rule.js'
import { referencesQuerySchema } from './schemas.js'

/**
 * The selected quotes, split into those that can be deleted and those that
 * cannot.
 * @typedef {object} SplitSelection
 * @property {import('#/server/common/types/quote.js').QuoteWithDeleteEligibility[]} deletable
 * @property {import('#/server/common/types/quote.js').QuoteWithDeleteEligibility[]} blocked
 */

/**
 * References the backend does not know belong to neither group.
 * @param {object} params
 * @param {import('#/server/common/types/quote.js').QuoteWithDeleteEligibility[]} params.quotes
 * @param {Set<string>} params.references - the selected NRL references
 * @returns {SplitSelection}
 */
const splitSelection = ({ quotes, references }) => {
  const selected = quotes.filter((quote) => references.has(quote.reference))

  return {
    deletable: selected.filter((quote) => quote.deleteEligible),
    blocked: selected.filter((quote) => !quote.deleteEligible)
  }
}

export const bulkDeleteConfirmController = {
  options: {
    validate: {
      query: referencesQuerySchema
    }
  },
  async handler(request, h) {
    const references = new Set(request.query.references ?? [])
    const result = await getQuotes()

    if (result.errorMessage) {
      throw Boom.badGateway('Could not load quotes from the backend', {
        message: result.errorMessage
      })
    }

    const { deletable, blocked } = splitSelection({
      quotes: result.quotes ?? [],
      references
    })

    if (deletable.length === 0) {
      // Nothing blocked means nothing was selected that the backend knows
      const notification = refusedByRuleNotification({
        committed: countCommitted(blocked),
        refused: blocked.length,
        whenNoneCommitted: homeNotifications.quotesBulkNoneSelected
      })

      return h.redirect(`/?notification=${notification}`)
    }

    const quotePlural = deletable.length === 1 ? 'quote' : 'quotes'
    return h.view('quotes/bulk-delete/index', {
      pageTitle: `Delete ${deletable.length} ${quotePlural}?`,
      heading: `Delete ${deletable.length} ${quotePlural}?`,
      quotes: deletable,
      // The quotes that cannot be deleted go with the form, so the result
      // reports them
      references: [...deletable, ...blocked].map((quote) => quote.reference)
    })
  }
}
