// @vitest-environment jsdom
import { getByRole } from '@testing-library/dom'
import { http, HttpResponse } from 'msw'
import { vi } from 'vitest'
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { loadPage, authenticatedRequest } from '#/test-utils/load-page.js'
import { firstRowCellTexts } from '#/test-utils/table-cell-texts.js'
import {
  singleQuoteFixture,
  multipleQuotesFixture,
  ineligibleQuoteFixture,
  customerQuoteCompletedByApprovedUserFixture,
  quoteWithOnlyCustomerEmailsFixture,
  committedQuoteFixture,
  originalEmailLabel,
  certificateEmailLabel,
  quotesDeleteCommittedUrl,
  quotesDeleteNotEligibleUrl,
  quotesDeletePartialUrl,
  quotesBulkNoneSelectedUrl
} from '#/test-utils/fixtures/quotes.js'
import { statusCodes } from '#/server/common/constants/status-codes.js'
import { config } from '#/config/config.js'

// Run as production with an approved address list so the ineligible fixture
// (created with an external address) is genuinely refused
vi.mock('#/config/config.js', async (importOriginal) => {
  const { config } = await importOriginal()
  const { productionDeleteEligibilityConfig } =
    await import('#/test-utils/production-delete-eligibility.js')
  return productionDeleteEligibilityConfig(config)
})

const backendUrl = config.get('backend.apiUrl')
const quotesEndpoint = `${backendUrl}/quotes`
const deleteEndpoint = (reference) => `${backendUrl}/quotes/${reference}`
const bulkDeleteUrl = '/quotes/delete'

const [committedQuote] = committedQuoteFixture
const [deletableQuote] = singleQuoteFixture
const [unapprovedQuote] = ineligibleQuoteFixture
const committedSelectionUrl = `${bulkDeleteUrl}?references=${committedQuote.reference}`
const mixedSelectionUrl = `${bulkDeleteUrl}?references=${deletableQuote.reference}&references=${committedQuote.reference}`
const blockedSelectionUrl = `${bulkDeleteUrl}?references=${committedQuote.reference}&references=${unapprovedQuote.reference}`

const mswServer = setupMswServer()

const stubQuotes = (quotes = singleQuoteFixture) =>
  mswServer.use(http.get(quotesEndpoint, () => HttpResponse.json(quotes)))

const stubDelete = (reference, status) =>
  mswServer.use(
    http.delete(
      deleteEndpoint(reference),
      () => new HttpResponse(null, { status })
    )
  )

describe('Bulk delete quotes confirmation page', () => {
  const getServer = setupTestServer()

  it('renders the selected quotes with a confirmation button', async () => {
    stubQuotes()

    const document = await loadPage({
      requestUrl: '/quotes/delete?references=NRL-000001',
      server: getServer(),
      auth: authenticatedRequest
    })

    expect(document.body).toHaveTextContent('Delete 1 quote?')
    expect(document.body).toHaveTextContent('NRL-000001')
    expect(document.body).toHaveTextContent('developer@housebuilder.com')
    expect(document.body).toHaveTextContent(
      'Deleting these quotes is permanent and cannot be undone.'
    )
    expect(
      document.querySelector(
        'form[action="/quotes/delete"] input[name="references"][value="NRL-000001"]'
      )
    ).not.toBeNull()
    expect(
      document.querySelector('form input[name="csrfToken"]')
    ).toBeInTheDocument()
  })

  it('shows the original and certificate emails of each selected quote', async () => {
    const { reference, email, user } =
      customerQuoteCompletedByApprovedUserFixture
    stubQuotes([customerQuoteCompletedByApprovedUserFixture])

    const document = await loadPage({
      requestUrl: `${bulkDeleteUrl}?references=${reference}`,
      server: getServer(),
      auth: authenticatedRequest
    })

    expect(firstRowCellTexts(getByRole(document, 'table'))).toMatchObject({
      [originalEmailLabel]: email.address,
      [certificateEmailLabel]: user.email
    })
  })

  it.each([
    {
      refusal: 'the address rule refuses every selected quote',
      quotes: ineligibleQuoteFixture,
      url: `${bulkDeleteUrl}?references=${unapprovedQuote.reference}`,
      location: quotesBulkNoneSelectedUrl
    },
    {
      refusal: 'every selected quote has a commitment certificate',
      quotes: committedQuoteFixture,
      url: committedSelectionUrl,
      location: quotesDeleteCommittedUrl
    },
    {
      refusal: 'a commitment certificate and an address each refuse a quote',
      quotes: [...committedQuoteFixture, ...ineligibleQuoteFixture],
      url: blockedSelectionUrl,
      location: quotesDeleteNotEligibleUrl
    }
  ])(
    'sends the user back to $location when $refusal',
    async ({ quotes, url, location }) => {
      stubQuotes(quotes)

      const response = await getServer().inject({
        method: 'GET',
        url,
        auth: authenticatedRequest
      })

      expect(response.statusCode).toBe(302)
      expect(response.headers.location).toBe(location)
    }
  )

  it('lists the quotes that can be deleted and keeps the commitment certificate ones with the form', async () => {
    stubQuotes([...singleQuoteFixture, ...committedQuoteFixture])

    const document = await loadPage({
      requestUrl: mixedSelectionUrl,
      server: getServer(),
      auth: authenticatedRequest
    })

    expect(document.body).toHaveTextContent('Delete 1 quote?')
    expect(document.body).not.toHaveTextContent(committedQuote.reference)
    const { form } = getByRole(document, 'button', {
      name: 'Yes, delete 1 quote'
    })
    const { FormData } = document.defaultView
    expect(new FormData(form).getAll('references')).toEqual([
      deletableQuote.reference,
      committedQuote.reference
    ])
  })

  it('rejects references that do not match the NRL format', async () => {
    const response = await getServer().inject({
      method: 'GET',
      url: '/quotes/delete?references=not-a-reference',
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(400)
  })

  it('deletes the selected quotes and redirects to the quotes list', async () => {
    stubQuotes(multipleQuotesFixture)
    stubDelete('NRL-000001', statusCodes.noContent)
    stubDelete('NRL-000002', statusCodes.noContent)

    const response = await getServer().inject({
      method: 'POST',
      url: bulkDeleteUrl,
      payload: { references: ['NRL-000001', 'NRL-000002'] },
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(303)
    expect(response.headers.location).toBe(
      '/?notification=quotes-deleted&deletedCount=2'
    )
  })

  it('reports a partial failure when some quotes cannot be deleted', async () => {
    stubQuotes(multipleQuotesFixture)
    stubDelete('NRL-000001', statusCodes.noContent)
    stubDelete('NRL-000002', statusCodes.internalServerError)

    const response = await getServer().inject({
      method: 'POST',
      url: bulkDeleteUrl,
      payload: { references: ['NRL-000001', 'NRL-000002'] },
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(303)
    expect(response.headers.location).toBe(quotesDeletePartialUrl)
  })

  it('reports a not-eligible banner and deletes nothing when every quote fails the eligibility check', async () => {
    stubQuotes(ineligibleQuoteFixture)

    const response = await getServer().inject({
      method: 'POST',
      url: bulkDeleteUrl,
      payload: { references: ['NRL-000003'] },
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(303)
    expect(response.headers.location).toBe(quotesDeleteNotEligibleUrl)
  })

  it('deletes a quote when only its certificate email is approved', async () => {
    const { reference } = customerQuoteCompletedByApprovedUserFixture
    stubQuotes([customerQuoteCompletedByApprovedUserFixture])
    stubDelete(reference, statusCodes.noContent)

    const response = await getServer().inject({
      method: 'POST',
      url: bulkDeleteUrl,
      payload: { references: [reference] },
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(303)
    expect(response.headers.location).toBe(
      '/?notification=quotes-deleted&deletedCount=1'
    )
  })

  it('deletes nothing when neither email of a quote is approved', async () => {
    stubQuotes([quoteWithOnlyCustomerEmailsFixture])

    const response = await getServer().inject({
      method: 'POST',
      url: bulkDeleteUrl,
      payload: { references: [quoteWithOnlyCustomerEmailsFixture.reference] },
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(303)
    expect(response.headers.location).toBe(quotesDeleteNotEligibleUrl)
  })

  it('deletes only the eligible quotes and reports a partial result', async () => {
    stubQuotes([...multipleQuotesFixture, ...ineligibleQuoteFixture])
    stubDelete('NRL-000001', statusCodes.noContent)

    const response = await getServer().inject({
      method: 'POST',
      url: bulkDeleteUrl,
      payload: { references: ['NRL-000001', 'NRL-000003'] },
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(303)
    expect(response.headers.location).toBe(quotesDeletePartialUrl)
  })

  it('reports a failure when no quotes could be deleted', async () => {
    stubQuotes()
    stubDelete('NRL-000001', statusCodes.internalServerError)

    const response = await getServer().inject({
      method: 'POST',
      url: bulkDeleteUrl,
      payload: { references: ['NRL-000001'] },
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(303)
    expect(response.headers.location).toBe(
      '/?notification=quotes-delete-failed'
    )
  })

  it.each([
    {
      outcome: 'every selected quote has a commitment certificate',
      quotes: committedQuoteFixture,
      references: [committedQuote.reference],
      deletes: {},
      location: quotesDeleteCommittedUrl
    },
    {
      outcome: 'the backend keeps every quote it was asked to delete',
      quotes: singleQuoteFixture,
      references: [deletableQuote.reference],
      deletes: { [deletableQuote.reference]: statusCodes.conflict },
      location: quotesDeleteCommittedUrl
    },
    {
      outcome: 'a commitment certificate and an address each refuse a quote',
      quotes: [...committedQuoteFixture, ...ineligibleQuoteFixture],
      references: [committedQuote.reference, unapprovedQuote.reference],
      deletes: {},
      location: quotesDeleteNotEligibleUrl
    },
    {
      outcome: 'a committed quote is selected with a reference that has gone',
      quotes: committedQuoteFixture,
      references: [committedQuote.reference, unapprovedQuote.reference],
      deletes: {},
      location: quotesDeleteCommittedUrl
    },
    {
      outcome: 'one of two quotes is kept for its commitment certificate',
      quotes: [...singleQuoteFixture, ...committedQuoteFixture],
      references: [deletableQuote.reference, committedQuote.reference],
      deletes: { [deletableQuote.reference]: statusCodes.noContent },
      location: quotesDeletePartialUrl
    }
  ])(
    'redirects to $location when $outcome',
    async ({ quotes, references, deletes, location }) => {
      stubQuotes(quotes)
      Object.entries(deletes).forEach(([reference, status]) =>
        stubDelete(reference, status)
      )

      const response = await getServer().inject({
        method: 'POST',
        url: bulkDeleteUrl,
        payload: { references },
        auth: authenticatedRequest
      })

      expect(response.statusCode).toBe(303)
      expect(response.headers.location).toBe(location)
    }
  )

  it('rejects a payload with no references', async () => {
    const response = await getServer().inject({
      method: 'POST',
      url: '/quotes/delete',
      payload: { references: [] },
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(400)
  })
})
