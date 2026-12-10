const emailTypeTexts = new Map([
  ['quote_results', 'Quote results'],
  ['resend_quote_link', 'Resend quote link'],
  ['retrieve_quote_link', 'Retrieve quote link'],
  ['commitment_certificate_link', 'Commitment certificate']
])

/**
 * The label of an email type, as the emails table on the quote page shows it.
 * A type this admin does not know is shown as it is stored rather than blank.
 * @param {string} [value] - the email type the backend stores
 * @returns {string | undefined}
 */
export const emailTypeText = (value) => emailTypeTexts.get(value) ?? value
