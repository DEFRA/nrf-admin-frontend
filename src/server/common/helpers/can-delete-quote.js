import { config } from '#/config/config.js'
import { matchesEmailPattern } from './matches-email-pattern.js'

/**
 * Why this app will not offer or attempt to delete a quote.
 * @typedef {'commitment-certificate' | 'approved-email'} DeleteBlockReason
 */

/**
 * The reasons by name, for the pages and controllers that compare them.
 * @type {{ commitmentCertificate: DeleteBlockReason, approvedEmail: DeleteBlockReason }}
 */
export const deleteBlockReasons = {
  commitmentCertificate: 'commitment-certificate',
  approvedEmail: 'approved-email'
}

/**
 * What the admin pages work out about deleting a quote.
 * @typedef {object} DeleteEligibility
 * @property {boolean} deleteEligible - whether this app offers and attempts the delete
 * @property {DeleteBlockReason | null} deleteBlockReason - why it does not, or null when it does
 */

/**
 * Determines whether a quote may be deleted, based on the email it was created
 * with and the Defra ID email its commitment certificate was created with.
 *
 * Outside production any quote can be deleted — non-genuine quotes from
 * testing and operational activity are fair game. In production a quote can be
 * deleted when either email is an approved internal address, so a quote with
 * only customer emails cannot be removed from the admin UI. An empty pattern
 * list in production disables deletion entirely (fail-safe).
 *
 * Ported from nrf-backend when the backend endpoint was opened to the
 * request-to-use journey — the approved-address rule is this
 * app's concern, applied wherever a delete is offered or attempted.
 *
 * @param {object} params
 * @param {Pick<import('#/server/common/types/quote.js').Quote, 'email' | 'user'>} params.quote
 * @param {string[]} params.patterns - approved email addresses or @domain suffixes
 * @param {boolean} params.isProd - whether the running environment is production
 * @returns {boolean} whether the quote passes the approved-address rule
 */
export const canDeleteQuote = ({ quote, patterns, isProd }) => {
  if (!isProd) {
    return true
  }

  return [quote.email?.address, quote.user?.email]
    .filter(Boolean)
    .some((email) => matchesEmailPattern({ email, patterns }))
}

/**
 * Why this app will not delete a quote, or null when it will. Where committed
 * quotes are protected, the backend keeps a quote that has a commitment
 * certificate and no approved email, and says so in the list it returns.
 *
 * @param {object} params
 * @param {Pick<import('#/server/common/types/quote.js').Quote, 'deleteEligible' | 'email' | 'user'>} params.quote - the quote as the backend returns it
 * @param {string[]} params.patterns - approved email addresses or @domain suffixes
 * @param {boolean} params.isProd - whether the running environment is production
 * @returns {DeleteBlockReason | null}
 */
export const getDeleteBlockReason = ({ quote, patterns, isProd }) => {
  if (quote.deleteEligible === false) {
    return deleteBlockReasons.commitmentCertificate
  }

  return canDeleteQuote({ quote, patterns, isProd })
    ? null
    : deleteBlockReasons.approvedEmail
}

/**
 * What the admin pages work out about deleting a quote, with this app's own
 * settings applied.
 * @param {import('#/server/common/types/quote.js').Quote} quote - the quote as the backend returns it
 * @returns {DeleteEligibility}
 */
export const getDeleteEligibility = (quote) => {
  const deleteBlockReason = getDeleteBlockReason({
    quote,
    patterns: config.get('quoteDelete.eligibleEmailPatterns'),
    isProd: config.get('cdpEnvironment') === 'prod'
  })

  return { deleteBlockReason, deleteEligible: deleteBlockReason === null }
}
