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
 * Determines whether a quote may be deleted based on its creator's email.
 *
 * Outside production any quote can be deleted — non-genuine quotes from
 * testing and operational activity are fair game. In production only quotes
 * created with an approved internal address can be deleted, so genuine
 * customer activity cannot be removed from the admin UI. An empty pattern
 * list in production disables deletion entirely (fail-safe).
 *
 * The approved-address rule is this app's concern, applied wherever a delete
 * is offered or attempted.
 *
 * @param {object} params
 * @param {string | null | undefined} params.email - quote creator's email address
 * @param {string[]} params.patterns - approved email addresses or @domain suffixes
 * @param {boolean} params.isProd - whether the running environment is production
 * @returns {boolean} whether the quote passes the approved-address rule
 */
export const canDeleteQuote = ({ email, patterns, isProd }) => {
  if (!isProd) {
    return true
  }

  if (!email) {
    return false
  }

  return matchesEmailPattern({ email, patterns })
}

/**
 * Why this app will not delete a quote, or null when it will. The backend
 * keeps a quote that has a commitment certificate where committed quotes are
 * protected, and says so in the list it returns.
 *
 * @param {object} params
 * @param {Pick<import('#/server/common/types/quote.js').Quote, 'deleteEligible' | 'email'>} params.quote - the quote as the backend returns it
 * @param {string[]} params.patterns - approved email addresses or @domain suffixes
 * @param {boolean} params.isProd - whether the running environment is production
 * @returns {DeleteBlockReason | null}
 */
export const getDeleteBlockReason = ({ quote, patterns, isProd }) => {
  if (quote.deleteEligible === false) {
    return deleteBlockReasons.commitmentCertificate
  }

  return canDeleteQuote({ email: quote.email?.address, patterns, isProd })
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
