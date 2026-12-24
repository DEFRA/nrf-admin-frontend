// @vitest-environment jsdom
import { getAllByRole, getByRole } from '@testing-library/dom'
import { http, HttpResponse } from 'msw'
import { vi } from 'vitest'
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { loadPage, authenticatedRequest } from '#/test-utils/load-page.js'
import {
  quotesToSortFixture,
  housingUnitsHeading,
  certificateCreatedHeading,
  selectAllQuotesLabel
} from '#/test-utils/fixtures/quotes.js'
import { config } from '#/config/config.js'

const quotesEndpoint = `${config.get('backend.apiUrl')}/quotes`

const mswServer = setupMswServer()

const [olderQuote, newerQuote] = quotesToSortFixture

const quoteReferences = () =>
  getAllByRole(getByRole(document.body, 'table'), 'row')
    .slice(1)
    .map((row) => getByRole(row, 'link').textContent)

const sortBy = (heading) =>
  getByRole(document.body, 'button', { name: heading }).click()

describe('Quotes table sorting', () => {
  const getServer = setupTestServer()

  // Puts the quotes table, as the home page renders it, on the page and runs
  // the client script over it
  beforeEach(async () => {
    mswServer.use(
      http.get(quotesEndpoint, () => HttpResponse.json(quotesToSortFixture))
    )
    const homePage = await loadPage({
      requestUrl: '/',
      server: getServer(),
      auth: authenticatedRequest
    })
    document.body.innerHTML = getByRole(homePage, 'table').outerHTML
    document.body.classList.add('govuk-frontend-supported')
    vi.resetModules()
    await import('./application.js')
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('sorts the quotes newest first, with the checkbox column present', () => {
    expect(
      getByRole(document.body, 'checkbox', {
        name: selectAllQuotesLabel
      })
    ).toBeInTheDocument()
    expect(quoteReferences()).toEqual([
      newerQuote.reference,
      olderQuote.reference
    ])
  })

  it('sorts by housing units, fewest first', () => {
    sortBy(housingUnitsHeading)

    expect(quoteReferences()).toEqual([
      olderQuote.reference,
      newerQuote.reference
    ])
  })

  it('sorts by certificate created, earliest first', () => {
    sortBy(housingUnitsHeading)
    sortBy(certificateCreatedHeading)

    expect(quoteReferences()).toEqual([
      newerQuote.reference,
      olderQuote.reference
    ])
  })
})
