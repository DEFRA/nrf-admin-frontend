// @vitest-environment jsdom
import { getAllByRole, getByRole } from '@testing-library/dom'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { showHomePage } from '#/test-utils/show-home-page.js'
import {
  quotesToSortFixture,
  unitsHeading,
  certificateCreatedHeading,
  selectAllQuotesLabel
} from '#/test-utils/fixtures/quotes.js'

const mswServer = setupMswServer()

const [olderQuote, newerQuote] = quotesToSortFixture

const quoteReferences = () =>
  getAllByRole(getByRole(document.body, 'table'), 'row')
    .slice(1)
    .map((row) => getByRole(row, 'link').textContent)

const sortBy = (heading) =>
  userEvent.click(getByRole(document.body, 'button', { name: heading }))

describe('Quotes table sorting', () => {
  const getServer = setupTestServer()

  // Runs the client script over the home page as the server renders it
  beforeEach(async () => {
    await showHomePage({
      server: getServer(),
      mswServer,
      quotes: quotesToSortFixture
    })
    document.body.classList.add('govuk-frontend-supported')
    vi.resetModules()
    await import('./application.js')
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

  it('sorts by housing units, fewest first', async () => {
    await sortBy(unitsHeading)

    expect(quoteReferences()).toEqual([
      olderQuote.reference,
      newerQuote.reference
    ])
  })

  it('sorts by certificate created, earliest first', async () => {
    await sortBy(unitsHeading)
    await sortBy(certificateCreatedHeading)

    expect(quoteReferences()).toEqual([
      newerQuote.reference,
      olderQuote.reference
    ])
  })
})
