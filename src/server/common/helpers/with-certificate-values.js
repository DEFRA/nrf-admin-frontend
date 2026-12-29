/**
 * @typedef {import('#/server/common/types/quote.js').Quote} Quote
 * @typedef {import('#/server/common/types/quote.js').Edp} Edp
 */

/**
 * A quote as the backend returns it: without edps once it has a certificate.
 * @typedef {Omit<Quote, 'edps'> & { edps?: Edp[] }} BackendQuote
 */

/**
 * A quote from the backend with its certificate's values where the admin pages
 * read them. A quote with a certificate takes its issue date and EDPs from it,
 * and the backend lists each EDP's impact apart. A backend that sends no
 * certificate object is read as it is.
 *
 * @param {BackendQuote} quote - the quote as the backend returns it
 * @returns {Quote}
 */
export const withCertificateValues = (quote) => {
  const { commitmentCertificate, edpImpacts = [] } = quote
  if (!commitmentCertificate) {
    return /** @type {Quote} */ (quote)
  }
  return {
    ...quote,
    commitmentCertificateCreatedAt: commitmentCertificate.createdAt,
    edps: commitmentCertificate.edps.map((edp) => ({
      impact: null,
      catchments: null,
      ...edp,
      ...edpImpacts.find(({ edpId }) => edpId === edp.edpId)
    }))
  }
}
