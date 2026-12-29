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
  certificateEmailLabel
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
const partialResultUrl =
  '/?notification=quotes-delete-partial&deletedCount=1&totalCount=2'
const committedResultUrl = '/?notification=quotes-delete-committed'
const blockedResultUrl = '/?notification=quotes-delete-blocked'

const [committedQuote] = committedQuoteFixture
const [deletableQuote] = singleQuoteFixture
const [unapprovedQuote] = ineligibleQuoteFixture
const committedSelectionUrl = `/quotes/delete?references=${committedQuote.reference}`
const mixedSelectionUrl = `/quotes/delete?references=${deletableQuote.reference}&references=${committedQuote.reference}`
const blockedSelectionUrl = `/quotes/delete?references=${committedQuote.reference}&references=${unapprovedQuote.reference}`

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

  it('omits selected quotes that are not eligible for deletion', async () => {
    mswServer.use(
      http.get(quotesEndpoint, () => HttpResponse.json(ineligibleQuoteFixture))
    )

    const response = await getServer().inject({
      method: 'GET',
      url: '/quotes/delete?references=NRL-000003',
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(302)
    expect(response.headers.location).toBe(
      '/?notification=quotes-bulk-none-selected'
    )
  })

  it('sends the user back with the commitment certificate as the reason when every selected quote has one', async () => {
    stubQuotes(committedQuoteFixture)

    const response = await getServer().inject({
      method: 'GET',
      url: committedSelectionUrl,
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(302)
    expect(response.headers.location).toBe(committedResultUrl)
  })

  it('sends the user back naming neither rule when a commitment certificate and an unapproved address each refused a quote', async () => {
    stubQuotes([...committedQuoteFixture, ...ineligibleQuoteFixture])

    const response = await getServer().inject({
      method: 'GET',
      url: blockedSelectionUrl,
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(302)
    expect(response.headers.location).toBe(blockedResultUrl)
  })

  it('lists the quotes that can be deleted and keeps the commitment certificate ones with the form', async () => {
    stubQuotes([...singleQuoteFixture, ...committedQuoteFixture])

    const document = await loadPage({
      requestUrl: mixedSelectionUrl,
      server: getServer(),
      auth: authenticatedRequest
    })

    expect(document.body).toHaveTextContent('Delete 1 quote?')
    expect(document.body).not.toHaveTextContent(committedQuote.reference)
    expect(
      document.querySelector(
        `form[action="/quotes/delete"] input[name="references"][value="${committedQuote.reference}"]`
      )
    ).not.toBeNull()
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
    expect(response.headers.location).toBe(partialResultUrl)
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
    expect(response.headers.location).toBe(
      '/?notification=quotes-delete-not-eligible'
    )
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
    expect(response.headers.location).toBe(
      '/?notification=quotes-delete-not-eligible'
    )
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
    expect(response.headers.location).toBe(partialResultUrl)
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

  it('deletes nothing and names the commitment certificates when every selected quote has one', async () => {
    stubQuotes(committedQuoteFixture)

    const response = await getServer().inject({
      method: 'POST',
      url: bulkDeleteUrl,
      payload: { references: [committedQuote.reference] },
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(303)
    expect(response.headers.location).toBe(committedResultUrl)
  })

  it('names the commitment certificates when the backend keeps every quote it was asked to delete', async () => {
    stubQuotes()
    stubDelete(deletableQuote.reference, statusCodes.conflict)

    const response = await getServer().inject({
      method: 'POST',
      url: bulkDeleteUrl,
      payload: { references: [deletableQuote.reference] },
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(303)
    expect(response.headers.location).toBe(committedResultUrl)
  })

  it('names neither rule when a commitment certificate and an unapproved address each refused a quote', async () => {
    stubQuotes([...committedQuoteFixture, ...ineligibleQuoteFixture])

    const response = await getServer().inject({
      method: 'POST',
      url: bulkDeleteUrl,
      payload: {
        references: [committedQuote.reference, unapprovedQuote.reference]
      },
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(303)
    expect(response.headers.location).toBe(blockedResultUrl)
  })

  it('reports a quote kept for its commitment certificate among the quotes that could not be deleted', async () => {
    stubQuotes([...singleQuoteFixture, ...committedQuoteFixture])
    stubDelete(deletableQuote.reference, statusCodes.noContent)

    const response = await getServer().inject({
      method: 'POST',
      url: bulkDeleteUrl,
      payload: {
        references: [deletableQuote.reference, committedQuote.reference]
      },
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(303)
    expect(response.headers.location).toBe(partialResultUrl)
  })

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
