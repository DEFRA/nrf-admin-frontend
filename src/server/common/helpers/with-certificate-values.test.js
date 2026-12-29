import {
  committedQuoteResponseFixture,
  quoteWithRequestToUseFixture,
  singleQuoteFixture
} from '#/test-utils/fixtures/quotes.js'
import { withCertificateValues } from './with-certificate-values.js'

const [quoteWithNoCertificate] = singleQuoteFixture

describe('#withCertificateValues', () => {
  it("should give a quote with a certificate the certificate's issue date and EDPs, with each EDP's impact", () => {
    const quote = withCertificateValues(committedQuoteResponseFixture)

    expect(quote.commitmentCertificateCreatedAt).toBe(
      quoteWithRequestToUseFixture.commitmentCertificateCreatedAt
    )
    expect(quote.edps).toEqual(quoteWithRequestToUseFixture.edps)
  })

  it('should keep a certificate EDP that has no impact entry', () => {
    const quote = withCertificateValues({
      ...committedQuoteResponseFixture,
      edpImpacts: []
    })

    expect(quote.edps).toEqual(
      committedQuoteResponseFixture.commitmentCertificate.edps
    )
  })

  it.each([
    {
      case: 'a quote with no certificate',
      quote: { ...quoteWithNoCertificate, commitmentCertificate: null }
    },
    {
      case: 'a committed quote from a backend that sends no certificate object',
      quote: quoteWithRequestToUseFixture
    }
  ])('should leave $case as it is', ({ quote }) => {
    expect(withCertificateValues(quote)).toEqual(quote)
  })
})
