import { addressAnswerHtml, yesNo } from '@defra/nrf-library'

const relationshipLabels = { employee: 'Employee', agent: 'Agent' }

/**
 * @typedef {import('#/server/common/types/summary-list.js').SummaryListValue} SummaryListValue
 * @typedef {import('#/server/common/types/summary-list.js').SummaryListRow} SummaryListRow
 * @typedef {import('#/server/common/types/quote.js').Quote} Quote
 */

/**
 * @param {string} [text]
 * @returns {SummaryListValue}
 */
const asText = (text) => ({ text })

/**
 * @param {Array<[string, SummaryListValue]>} answers - key and value pairs
 * @returns {SummaryListRow[]} summary list rows, omitting answers that do not apply
 */
const toRows = (answers) =>
  answers
    .filter(([, value]) => value.text || value.html)
    .map(([key, value]) => ({ key: { text: key }, value }))

/**
 * @param {Quote} quote - the quote as the backend returns it
 * @returns {Array<[string, SummaryListValue]>} who completed request to use and the developer they gave
 */
const requestToUseAnswers = ({
  user,
  organisation,
  developerFullName,
  address
}) => [
  [
    'Completed by',
    asText([user.firstName, user.lastName].filter(Boolean).join(' '))
  ],
  ['Email address', asText(user.email)],
  ['Defra ID', asText(user.defraId)],
  [
    'Requesting to use the levy as',
    asText(relationshipLabels[organisation?.relationshipType] ?? 'Individual')
  ],
  ['Organisation', asText(organisation?.name)],
  ['Organisation Defra ID', asText(organisation?.defraId)],
  ['Developer name', asText(developerFullName)],
  ['Address', { html: addressAnswerHtml(address) }]
]

/**
 * @param {Quote} quote - the quote as the backend returns it
 * @returns {'completed' | 'not-recorded' | 'not-completed'} whether request to use was completed, and if so whether its details were saved
 */
const requestToUseStatus = (quote) => {
  if (quote.user) {
    return 'completed'
  }
  return quote.commitmentCertificateCreatedAt ? 'not-recorded' : 'not-completed'
}

/**
 * The email the quote was created with, then who completed request to use and
 * the developer they gave. A quote whose certificate was created before these
 * were saved has none to show.
 * @param {Quote} quote - the quote as the backend returns it
 * @returns {{ status: 'completed' | 'not-recorded' | 'not-completed', rows: SummaryListRow[] }}
 */
export function getDeveloperDetails(quote) {
  const status = requestToUseStatus(quote)
  return {
    status,
    rows: toRows([
      ['Quote originally created by', asText(quote.email?.address)],
      ...(status === 'completed' ? requestToUseAnswers(quote) : [])
    ])
  }
}

/**
 * The planning amendment answers given in request to use, omitting those that
 * do not apply.
 * @param {Quote} quote - the quote as the backend returns it
 * @returns {SummaryListRow[]}
 */
export const getAmendmentRows = ({ amendment }) =>
  toRows([
    [
      'Amendment to an existing planning permission',
      asText(yesNo(amendment?.isAmendment))
    ],
    [
      'Original permission committed to the levy',
      asText(yesNo(amendment?.isOriginalNrl))
    ],
    ['Original NRL reference', asText(amendment?.originalNrlReference)]
  ])
