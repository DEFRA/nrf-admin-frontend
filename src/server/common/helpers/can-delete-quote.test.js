import {
  canDeleteQuote,
  deleteBlockReasons,
  getDeleteBlockReason
} from './can-delete-quote.js'
import {
  ineligibleQuoteFixture,
  singleQuoteFixture
} from '#/test-utils/fixtures/quotes.js'

describe('canDeleteQuote', () => {
  it.each([
    { email: 'developer@housebuilder.com', patterns: [] },
    { email: null, patterns: [] },
    { email: 'anything@example.com', patterns: ['@equalexperts.com'] }
  ])(
    'allows deleting a quote created by $email outside production',
    ({ email, patterns }) => {
      expect(canDeleteQuote({ email, patterns, isProd: false })).toBe(true)
    }
  )

  it.each([
    { email: 'ci-bot@equalexperts.com', patterns: ['@equalexperts.com'] },
    { email: 'tester@hyperact.co.uk', patterns: ['tester@hyperact.co.uk'] }
  ])(
    'allows deleting a quote created by $email in production',
    ({ email, patterns }) => {
      expect(canDeleteQuote({ email, patterns, isProd: true })).toBe(true)
    }
  )

  it.each([
    { email: 'developer@housebuilder.com', patterns: ['@equalexperts.com'] },
    { email: null, patterns: ['@equalexperts.com'] },
    { email: 'ci-bot@equalexperts.com', patterns: [] }
  ])(
    'refuses to delete a quote created by $email in production',
    ({ email, patterns }) => {
      expect(canDeleteQuote({ email, patterns, isProd: true })).toBe(false)
    }
  )
})

describe('getDeleteBlockReason', () => {
  const [unapprovedQuote] = ineligibleQuoteFixture
  const [approvedQuote] = singleQuoteFixture
  const patterns = [approvedQuote.email.address]

  it('names the commitment certificate when the backend keeps the quote', () => {
    expect(
      getDeleteBlockReason({
        quote: { ...unapprovedQuote, deleteEligible: false },
        patterns,
        isProd: true
      })
    ).toBe(deleteBlockReasons.commitmentCertificate)
  })

  it('names the approved-address rule when only that rule refuses the quote', () => {
    expect(
      getDeleteBlockReason({ quote: unapprovedQuote, patterns, isProd: true })
    ).toBe(deleteBlockReasons.approvedEmail)
  })

  it.each([
    {
      description: 'outside production, whatever its address',
      quote: unapprovedQuote,
      isProd: false
    },
    {
      description: 'in production, with an approved address',
      quote: approvedQuote,
      isProd: true
    }
  ])(
    'returns null when nothing refuses the quote $description',
    ({ quote, isProd }) => {
      expect(getDeleteBlockReason({ quote, patterns, isProd })).toBeNull()
    }
  )
})
