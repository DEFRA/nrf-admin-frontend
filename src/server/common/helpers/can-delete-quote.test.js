import { canDeleteQuote } from './can-delete-quote.js'
import { ineligibleQuoteFixture } from '#/test-utils/fixtures/quotes.js'

const approvedEmail = 'ci-bot@equalexperts.com'
const customerEmail = ineligibleQuoteFixture[0].email.address
const approvedPatterns = ['@equalexperts.com']

describe('canDeleteQuote', () => {
  it.each([
    {
      description: 'with no approved addresses',
      quote: { email: { address: customerEmail } },
      patterns: []
    },
    { description: 'with no emails', quote: {}, patterns: [] },
    {
      description: 'with only customer emails',
      quote: {
        email: { address: customerEmail },
        user: { email: customerEmail }
      },
      patterns: approvedPatterns
    }
  ])(
    'allows deleting a quote $description outside production',
    ({ quote, patterns }) => {
      expect(canDeleteQuote({ quote, patterns, isProd: false })).toBe(true)
    }
  )

  it.each([
    { original: approvedEmail, certificate: undefined },
    { original: approvedEmail, certificate: approvedEmail },
    { original: approvedEmail, certificate: customerEmail },
    { original: customerEmail, certificate: approvedEmail },
    { original: undefined, certificate: approvedEmail }
  ])(
    'allows deleting in production with original email $original and certificate email $certificate',
    ({ original, certificate }) => {
      const quote = {
        email: { address: original },
        user: certificate ? { email: certificate } : null
      }

      expect(
        canDeleteQuote({ quote, patterns: approvedPatterns, isProd: true })
      ).toBe(true)
    }
  )

  it('allows deleting in production when an email matches a full approved address', () => {
    expect(
      canDeleteQuote({
        quote: { email: { address: approvedEmail } },
        patterns: [approvedEmail],
        isProd: true
      })
    ).toBe(true)
  })

  it.each([
    {
      description: 'neither email is approved',
      quote: {
        email: { address: customerEmail },
        user: { email: customerEmail }
      },
      patterns: approvedPatterns
    },
    {
      description: 'it has no emails',
      quote: { user: null },
      patterns: approvedPatterns
    },
    {
      description: 'no addresses are approved',
      quote: {
        email: { address: approvedEmail },
        user: { email: approvedEmail }
      },
      patterns: []
    }
  ])(
    'refuses to delete in production when $description',
    ({ quote, patterns }) => {
      expect(canDeleteQuote({ quote, patterns, isProd: true })).toBe(false)
    }
  )
})
