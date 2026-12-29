import {
  canDeleteQuote,
  deleteBlockReasons,
  getDeleteBlockReason,
  getDeleteEligibility
} from './can-delete-quote.js'
import {
  committedQuoteFixture,
  ineligibleQuoteFixture,
  quoteWithRequestToUseFixture,
  singleQuoteFixture
} from '#/test-utils/fixtures/quotes.js'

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

describe('getDeleteBlockReason', () => {
  const [unapprovedQuote] = ineligibleQuoteFixture
  const [approvedQuote] = singleQuoteFixture
  const patterns = [approvedQuote.email.address]

  it.each([
    {
      reason: 'the backend keeps the quote',
      quote: committedQuoteFixture[0],
      isProd: true,
      expected: 'commitmentCertificate'
    },
    {
      reason: 'the backend keeps a quote this app would let go',
      quote: { ...approvedQuote, deleteEligible: false },
      isProd: true,
      expected: 'commitmentCertificate'
    },
    {
      reason: 'only the approved-address rule refuses it in production',
      quote: unapprovedQuote,
      isProd: true,
      expected: 'approvedEmail'
    },
    {
      reason:
        'the backend leaves deleteEligible out and only the approved-address rule refuses it in production',
      quote: { ...unapprovedQuote, deleteEligible: undefined },
      isProd: true,
      expected: 'approvedEmail'
    },
    {
      reason: 'nothing refuses it outside production, whatever its address',
      quote: unapprovedQuote,
      isProd: false,
      expected: null
    },
    {
      reason: 'nothing refuses it in production with an approved address',
      quote: approvedQuote,
      isProd: true,
      expected: null
    }
  ])('returns $expected when $reason', ({ quote, isProd, expected }) => {
    const result = getDeleteBlockReason({ quote, patterns, isProd })

    expect(result).toBe(expected === null ? null : deleteBlockReasons[expected])
  })
})

describe('getDeleteEligibility', () => {
  it('says a quote the backend keeps cannot be deleted, for its commitment certificate', () => {
    expect(getDeleteEligibility(committedQuoteFixture[0])).toEqual({
      deleteBlockReason: deleteBlockReasons.commitmentCertificate,
      deleteEligible: false
    })
  })

  it('says a committed quote the backend does not keep can be deleted', () => {
    expect(getDeleteEligibility(quoteWithRequestToUseFixture)).toEqual({
      deleteBlockReason: null,
      deleteEligible: true
    })
  })
})
