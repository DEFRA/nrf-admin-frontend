const relationshipLabels = { employee: 'Employee', agent: 'Agent' }

/**
 * @param {boolean | null} [answer]
 * @returns {string | undefined}
 */
const yesNo = (answer) => {
  if (answer == null) {
    return undefined
  }
  return answer ? 'Yes' : 'No'
}

/**
 * @param {object} [address] - the address saved with request to use
 * @returns {string}
 */
const addressText = (address) =>
  [
    address?.addressLine1,
    address?.addressLine2,
    address?.townOrCity,
    address?.county,
    address?.postcode
  ]
    .filter(Boolean)
    .join(', ')

/**
 * @param {Array<[string, string | undefined]>} answers - key and value text pairs
 * @returns {Array<{ key: { text: string }, value: { text: string } }>} summary list rows, omitting answers that do not apply
 */
const toRows = (answers) =>
  answers
    .filter(([, text]) => text)
    .map(([key, text]) => ({ key: { text: key }, value: { text } }))

/**
 * @param {object} quote - the quote as the backend returns it
 * @returns {Array<[string, string | undefined]>} who completed request to use and the developer they gave
 */
const requestToUseAnswers = ({
  user,
  organisation,
  developerFullName,
  address
}) => [
  ['Completed by', [user.firstName, user.lastName].filter(Boolean).join(' ')],
  ['Email address', user.email],
  ['Defra ID', user.defraId],
  [
    'Requesting to use the levy as',
    relationshipLabels[organisation?.relationshipType] ?? 'Individual'
  ],
  ['Organisation', organisation?.name],
  ['Organisation Defra ID', organisation?.defraId],
  ['Developer name', developerFullName],
  ['Address', addressText(address)]
]

/**
 * @param {object} quote - the quote as the backend returns it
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
 * @param {object} quote - the quote as the backend returns it
 * @returns {{ status: 'completed' | 'not-recorded' | 'not-completed', rows: Array<object> }}
 */
export function getDeveloperDetails(quote) {
  const status = requestToUseStatus(quote)
  return {
    status,
    rows: toRows([
      ['Quote originally created by', quote.email?.address],
      ...(status === 'completed' ? requestToUseAnswers(quote) : [])
    ])
  }
}

/**
 * The planning amendment answers given in request to use, omitting those that
 * do not apply.
 * @param {object} quote - the quote as the backend returns it
 * @returns {Array<{ key: { text: string }, value: { text: string } }>}
 */
export const getAmendmentRows = ({ amendment }) =>
  toRows([
    [
      'Amendment to an existing planning permission',
      yesNo(amendment?.isAmendment)
    ],
    [
      'Original permission committed to the levy',
      yesNo(amendment?.isOriginalNrl)
    ],
    ['Original NRL reference', amendment?.originalNrlReference]
  ])
