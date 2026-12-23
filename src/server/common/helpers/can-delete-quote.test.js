import {
  canDeleteQuote,
  deleteBlockReasons,
  getDeleteBlockReason,
  getDeleteEligibility
} from './can-delete-quote.js'
import {
  committedQuoteFixture,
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

  it.each([
    {
      reason: 'the backend keeps the quote',
      quote: { ...unapprovedQuote, deleteEligible: false },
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
})
