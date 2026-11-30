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
 * @param {object} quote - the quote as the backend returns it
 * @returns {Array<{ key: { text: string }, value: { text: string } }>} summary list rows, omitting answers that do not apply
 */
const requestToUseRows = ({
  user,
  organisation,
  developerFullName,
  address,
  amendment
}) =>
  [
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
    ['Address', addressText(address)],
    [
      'Amendment to an existing planning permission',
      yesNo(amendment?.isAmendment)
    ],
    [
      'Original permission committed to the levy',
      yesNo(amendment?.isOriginalNrl)
    ],
    ['Original NRL reference', amendment?.originalNrlReference]
  ]
    .filter(([, text]) => text)
    .map(([key, text]) => ({ key: { text: key }, value: { text } }))

/**
 * Who completed request to use and the answers they gave. A quote whose
 * certificate was created before these were saved has none to show.
 * @param {object} quote - the quote as the backend returns it
 * @returns {{ status: 'completed' | 'not-recorded' | 'not-completed', rows: Array<object> }}
 */
export function getRequestToUseDetails(quote) {
  if (quote.user) {
    return { status: 'completed', rows: requestToUseRows(quote) }
  }
  if (quote.commitmentCertificateCreatedAt) {
    return { status: 'not-recorded', rows: [] }
  }
  return { status: 'not-completed', rows: [] }
}
