/**
 * @typedef {import('#/server/common/types/quote.js').Quote} Quote
 */

/**
 * A quote from the backend with its certificate's values where the admin pages
 * read them. A quote with a certificate takes its issue date and EDPs from it,
 * and the backend lists each EDP's impact apart. A backend that sends no
 * certificate object is read as it is.
 *
 * @param {Quote} quote - the quote as the backend returns it
 * @returns {Quote}
 */
export const withCertificateValues = (quote) => {
  const { commitmentCertificate, edpImpacts = [] } = quote
  if (!commitmentCertificate) {
    return quote
  }
  return {
    ...quote,
    commitmentCertificateCreatedAt: commitmentCertificate.createdAt,
    edps: commitmentCertificate.edps.map((edp) => ({
      ...edp,
      ...edpImpacts.find(({ edpId }) => edpId === edp.edpId)
    }))
  }
}
