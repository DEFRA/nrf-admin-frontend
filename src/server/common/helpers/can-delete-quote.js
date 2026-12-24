import { matchesEmailPattern } from './matches-email-pattern.js'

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
 * request-to-use journey — eligibility is now this app's
 * concern, applied wherever a delete is offered or attempted.
 *
 * @param {object} params
 * @param {Pick<import('#/server/common/types/quote.js').Quote, 'email' | 'user'>} params.quote
 * @param {string[]} params.patterns - approved email addresses or @domain suffixes
 * @param {boolean} params.isProd - whether the running environment is production
 * @returns {boolean} whether the quote is eligible for deletion
 */
export const canDeleteQuote = ({ quote, patterns, isProd }) => {
  if (!isProd) {
    return true
  }

  return [quote.email?.address, quote.user?.email]
    .filter(Boolean)
    .some((email) => matchesEmailPattern({ email, patterns }))
}
