import { http, HttpResponse } from 'msw'
import { vi } from 'vitest'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import {
  singleQuoteFixture,
  ineligibleQuoteFixture,
  committedQuoteFixture
} from '#/test-utils/fixtures/quotes.js'
import { statusCodes } from '#/server/common/constants/status-codes.js'
import { config } from '#/config/config.js'
import { deleteQuotes } from './bulk-delete-quote.js'

vi.mock('#/config/config.js', async (importOriginal) => {
  const { config } = await importOriginal()
  const { productionDeleteEligibilityConfig } =
    await import('#/test-utils/production-delete-eligibility.js')
  return productionDeleteEligibilityConfig(config)
})

const quotesEndpoint = `${config.get('backend.apiUrl')}/quotes`

const mswServer = setupMswServer()

const [deletableQuote] = singleQuoteFixture
const [unapprovedQuote] = ineligibleQuoteFixture
const [committedQuote] = committedQuoteFixture
const references = [
  deletableQuote.reference,
  unapprovedQuote.reference,
  committedQuote.reference
]

describe('deleteQuotes', () => {
  beforeEach(() => {
    mswServer.use(
      http.get(quotesEndpoint, () =>
        HttpResponse.json([
          ...singleQuoteFixture,
          ...ineligibleQuoteFixture,
          ...committedQuoteFixture
        ])
      )
    )
  })

  it.each([
    {
      answer: 'deletes it',
      status: statusCodes.noContent,
      expected: {
        deleted: 1,
        failed: 2,
        notEligible: 2,
        committed: 1,
        unknown: 0
      }
    },
    {
      answer: 'keeps it for its commitment certificate',
      status: statusCodes.conflict,
      expected: {
        deleted: 0,
        failed: 3,
        notEligible: 3,
        committed: 2,
        unknown: 0
      }
    },
    {
      answer: 'errors',
      status: statusCodes.internalServerError,
      expected: {
        deleted: 0,
        failed: 3,
        notEligible: 2,
        committed: 1,
        unknown: 0
      }
    }
  ])(
    'counts what was refused and why when the backend $answer',
    async ({ status, expected }) => {
      mswServer.use(
        http.delete(
          `${quotesEndpoint}/${deletableQuote.reference}`,
          () => new HttpResponse(null, { status })
        )
      )

      expect(await deleteQuotes(references)).toEqual(expected)
    }
  )

  it('deletes nothing when the quotes cannot be read', async () => {
    mswServer.use(
      http.get(
        quotesEndpoint,
        () =>
          new HttpResponse(null, { status: statusCodes.internalServerError })
      )
    )

    expect(await deleteQuotes(references)).toEqual({
      deleted: 0,
      failed: 3,
      notEligible: 0,
      committed: 0,
      unknown: 0
    })
  })

  it('counts a reference the backend does not know apart from the rules', async () => {
    // The other quote has gone by the time the list is read again
    mswServer.use(
      http.get(quotesEndpoint, () => HttpResponse.json(committedQuoteFixture))
    )

    expect(
      await deleteQuotes([committedQuote.reference, unapprovedQuote.reference])
    ).toEqual({
      deleted: 0,
      failed: 2,
      notEligible: 2,
      committed: 1,
      unknown: 1
    })
  })
})
