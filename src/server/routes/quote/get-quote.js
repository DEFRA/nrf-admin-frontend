import { getRequestFromBackend } from '#/server/common/services/nrf-backend.js'
import { createLogger } from '#/server/common/helpers/logging/logger.js'
import { emailStatusTag } from '#/server/common/helpers/email-status-tag.js'
import { canDeleteQuote } from '#/server/common/helpers/can-delete-quote.js'
import { buildLevyHistory } from '#/server/common/helpers/build-levy-history.js'
import { config } from '#/config/config.js'
import { getAmendmentRows, getDeveloperDetails } from './developer-details.js'

const logger = createLogger()

const NE_OPERATIONS_EMAIL_TYPE = 'ne_operations_certificate'

/**
 * Who an email went to: the Natural England operations team for the email
 * telling them about a new commitment certificate, otherwise the developer.
 * @param {object} params
 * @param {string} params.emailType
 * @param {string} [params.developerEmailAddress]
 * @returns {string | undefined}
 */
const emailRecipient = ({ emailType, developerEmailAddress }) =>
  emailType === NE_OPERATIONS_EMAIL_TYPE
    ? 'Natural England operations team'
    : developerEmailAddress

/**
 * A quote from the backend, with what the quote page shows added.
 * @typedef {import('#/server/common/types/quote.js').Quote & {
 *   edps: Array<import('#/server/common/types/quote.js').Edp & { levyHistory: import('#/server/common/helpers/build-levy-history.js').LevyHistoryEntry[] }>,
 *   hasLevyHistory: boolean,
 *   developerDetails: ReturnType<typeof getDeveloperDetails>,
 *   amendmentRows: import('#/server/common/types/summary-list.js').SummaryListRow[],
 *   emailNotifications: Array<import('#/server/common/types/quote.js').EmailNotification & { recipient?: string, statusTag: { text: string, classes: string } }>,
 *   deleteEligible: boolean
 * }} QuotePage
 */

/**
 * The admin app reads quotes from the list endpoint — the per-quote endpoint
 * requires a Bearer token the admin session doesn't hold.
 *
 * @param {string} reference - NRL reference, e.g. NRL-000001
 * @returns {Promise<{ quote: QuotePage | null } | { errorMessage: string }>}
 */
export async function getQuote(reference) {
  try {
    const { payload } = await getRequestFromBackend({ endpointPath: '/quotes' })
    const found = payload.find((item) => item.reference === reference) ?? null
    const edps = (found?.edps ?? []).map((edp) => ({
      ...edp,
      levyHistory: edp.levyGbp ? buildLevyHistory(edp) : []
    }))
    const quote = found
      ? {
          ...found,
          edps,
          hasLevyHistory: edps.some((edp) => edp.levyHistory.length > 0),
          developerDetails: getDeveloperDetails(found),
          amendmentRows: getAmendmentRows(found),
          emailNotifications: (found.emailNotifications ?? []).map((n) => ({
            ...n,
            recipient: emailRecipient({
              emailType: n.emailType,
              developerEmailAddress: found.email?.address
            }),
            statusTag: emailStatusTag(
              n.notifySendStatus,
              n.emailType,
              n.notificationId ?? null
            )
          })),
          deleteEligible: canDeleteQuote({
            email: found.email?.address,
            patterns: config.get('quoteDelete.eligibleEmailPatterns'),
            isProd: config.get('cdpEnvironment') === 'prod'
          })
        }
      : null
    return { quote }
  } catch (error) {
    logger.error(error, 'Failed to fetch quotes from backend')
    return { errorMessage: 'An error occurred getting the quote' }
  }
}
