import {
  committedEdp,
  oldBackendCommittedQuoteFixture,
  quoteWithRequestToUseFixture,
  singleQuoteFixture
} from '#/test-utils/fixtures/quotes.js'
import { withCertificateValues } from './with-certificate-values.js'

const [quoteWithNoCertificate] = singleQuoteFixture

describe('#withCertificateValues', () => {
  it("should give a quote with a certificate the certificate's issue date and EDPs, with each EDP's impact", () => {
    const quote = withCertificateValues(quoteWithRequestToUseFixture)

    expect(quote.commitmentCertificateCreatedAt).toBe(
      quoteWithRequestToUseFixture.commitmentCertificate.createdAt
    )
    expect(quote.edps).toEqual([committedEdp])
  })

  it('should keep a certificate EDP that has no impact entry', () => {
    const quote = withCertificateValues({
      ...quoteWithRequestToUseFixture,
      edpImpacts: []
    })

    expect(quote.edps).toEqual(
      quoteWithRequestToUseFixture.commitmentCertificate.edps.map((edp) => ({
        ...edp,
        impact: null,
        catchments: null
      }))
    )
  })

  it.each([
    {
      case: 'a quote with no certificate',
      quote: quoteWithNoCertificate
    },
    {
      case: 'a committed quote from a backend that sends no certificate object',
      quote: oldBackendCommittedQuoteFixture
    }
  ])('should leave $case as it is', ({ quote }) => {
    expect(withCertificateValues(quote)).toEqual(quote)
  })
})
