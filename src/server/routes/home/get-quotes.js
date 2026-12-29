import { yesNo } from '@defra/nrf-library'

import { getRequestFromBackend } from '#/server/common/services/nrf-backend.js'
import { createLogger } from '#/server/common/helpers/logging/logger.js'
import { emailStatusTag } from '#/server/common/helpers/email-status-tag.js'
import { canDeleteQuote } from '#/server/common/helpers/can-delete-quote.js'
import { applicantTypeText } from '#/server/common/helpers/applicant-type.js'
import { withCertificateValues } from '#/server/common/helpers/with-certificate-values.js'
import { config } from '#/config/config.js'

const logger = createLogger()

/**
 * @typedef {import('#/server/common/types/quote.js').Quote} Quote
 */

/**
 * @typedef {object} QuoteTableColumns
 * @property {string} [applicantType] Agent, Employee or Individual, once request to use is completed
 * @property {string} [isAmendmentText] Yes or No, once request to use is completed
 */

/**
 * @typedef {Quote & QuoteTableColumns & { deleteEligible: boolean }} QuoteTableRow
 */

/**
 * The quotes table columns that change once request to use is completed.
 * @param {Quote} quote - the quote with its certificate's values
 * @returns {QuoteTableColumns}
 */
const requestToUseColumns = ({ user, organisation, amendment }) => ({
  applicantType: user ? applicantTypeText(organisation) : undefined,
  isAmendmentText: yesNo(amendment?.isAmendment)
})

/**
 * @param {Quote[]} quotes - the quotes with their certificates' values
 * @returns {QuoteTableRow[]}
 */
const transformQuotes = (quotes) =>
  quotes.map((quote) => ({
    ...quote,
    ...requestToUseColumns(quote),
    email: {
      ...quote.email,
      statusTag: emailStatusTag(
        quote.email?.notifySendStatus,
        quote.email?.emailType
      )
    },
    deleteEligible: canDeleteQuote({
      quote,
      patterns: config.get('quoteDelete.eligibleEmailPatterns'),
      isProd: config.get('cdpEnvironment') === 'prod'
    })
  }))

/**
 * @returns {Promise<{ quotes: QuoteTableRow[] } | { errorMessage: string }>}
 */
export async function getQuotes() {
  try {
    const { payload } = await getRequestFromBackend({ endpointPath: '/quotes' })
    return { quotes: transformQuotes(payload.map(withCertificateValues)) }
  } catch (error) {
    logger.error(error, 'Failed to fetch quotes from backend')
    return { errorMessage: 'An error occurred getting quotes' }
  }
}
