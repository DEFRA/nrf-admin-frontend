// @vitest-environment jsdom
import { getByRole, queryByRole } from '@testing-library/dom'
import userEvent from '@testing-library/user-event'
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { showHomePage } from '#/test-utils/show-home-page.js'
import {
  multipleQuotesFixture,
  selectAllQuotesLabel
} from '#/test-utils/fixtures/quotes.js'
import { initSelectAll } from './select-all.js'

const mswServer = setupMswServer()

const checkbox = (name) => getByRole(document.body, 'checkbox', { name })

const quoteCheckboxes = () =>
  multipleQuotesFixture.map(({ reference }) =>
    checkbox(`Select quote ${reference}`)
  )

describe('Select all quotes checkbox', () => {
  const getServer = setupTestServer()

  it('ticks and unticks every quote', async () => {
    await showHomePage({
      server: getServer(),
      mswServer,
      quotes: multipleQuotesFixture
    })
    initSelectAll()

    await userEvent.click(checkbox(selectAllQuotesLabel))
    for (const quoteCheckbox of quoteCheckboxes()) {
      expect(quoteCheckbox).toBeChecked()
    }

    await userEvent.click(checkbox(selectAllQuotesLabel))
    for (const quoteCheckbox of quoteCheckboxes()) {
      expect(quoteCheckbox).not.toBeChecked()
    }
  })

  it('does nothing on a page with no quotes to select', async () => {
    await showHomePage({ server: getServer(), mswServer, quotes: [] })

    expect(queryByRole(document.body, 'checkbox')).not.toBeInTheDocument()
    expect(() => initSelectAll()).not.toThrow()
  })
})
