import { getRequestFromBackend } from '#/server/common/services/nrf-backend.js'
import { createLogger } from '#/server/common/helpers/logging/logger.js'
import { emailStatusTag } from '#/server/common/helpers/email-status-tag.js'
import { getDeleteEligibility } from '#/server/common/helpers/can-delete-quote.js'

const logger = createLogger()

/**
 * Adds to each quote what the admin pages show beside it, and whether it can
 * be deleted.
 * @param {import('#/server/common/types/quote.js').Quote[]} quotes - as the backend returns them
 * @returns {import('#/server/common/types/quote.js').QuoteWithDeleteEligibility[]}
 */
const transformQuotes = (quotes) =>
  quotes.map((quote) => ({
    ...quote,
    ...getDeleteEligibility(quote),
    boundary: {
      userInputType: quote.boundary.userInputType,
      filename: quote.boundary.filename
    },
    email: {
      ...quote.email,
      statusTag: emailStatusTag(
        quote.email?.notifySendStatus,
        quote.email?.emailType
      )
    }
  }))

/**
 * @returns {Promise<{ quotes: ReturnType<typeof transformQuotes> } | { errorMessage: string }>}
 */
export async function getQuotes() {
  try {
    const { payload } = await getRequestFromBackend({ endpointPath: '/quotes' })
    return { quotes: transformQuotes(payload) }
  } catch (error) {
    logger.error(error, 'Failed to fetch quotes from backend')
    return { errorMessage: 'An error occurred getting quotes' }
  }
}
