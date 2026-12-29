import {
  singleQuoteFixture,
  committedQuoteFixture
} from '#/test-utils/fixtures/quotes.js'
import { countCommitted, refusedByRuleNotification } from './refused-by-rule.js'

const [committedQuote] = committedQuoteFixture

describe('countCommitted', () => {
  it('counts only the quotes refused for their commitment certificate', () => {
    const quotes = [
      { ...committedQuote, deleteBlockReason: 'commitment-certificate' },
      { ...committedQuote, deleteBlockReason: 'approved-email' },
      ...singleQuoteFixture
    ]

    expect(countCommitted(quotes)).toBe(1)
  })
})

describe('refusedByRuleNotification', () => {
  const whenNoneCommitted = 'the-fallback'

  it.each([
    { committed: 0, refused: 2, expected: whenNoneCommitted },
    { committed: 2, refused: 2, expected: 'quotes-delete-committed' },
    { committed: 1, refused: 2, expected: 'quotes-delete-not-eligible' }
  ])(
    'returns $expected when $committed of $refused refused quotes have a certificate',
    ({ committed, refused, expected }) => {
      expect(
        refusedByRuleNotification({ committed, refused, whenNoneCommitted })
      ).toBe(expected)
    }
  )
})
