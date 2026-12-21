// @vitest-environment jsdom
import { http, HttpResponse } from 'msw'
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { loadPage, authenticatedRequest } from '#/test-utils/load-page.js'
import { runAxeChecks } from '#/test-utils/axe-helper.js'
import {
  singleQuoteFixture,
  quoteWithLevyBreakdownFixture,
  quoteWithLevyHistoryFixture,
  quoteWithTwoLpasFixture,
  quoteWithoutLpasFixture
} from '#/test-utils/fixtures/quotes.js'
import { config } from '#/config/config.js'

const backendUrl = config.get('backend.apiUrl')
const quotesEndpoint = `${backendUrl}/quotes`

const mswServer = setupMswServer()

describe('Quote page accessibility checks', () => {
  const getServer = setupTestServer()

  it('should have no HTML accessibility issues', async () => {
    mswServer.use(
      http.get(quotesEndpoint, () => HttpResponse.json(singleQuoteFixture))
    )

    const document = await loadPage({
      requestUrl: '/quote/NRL-000001',
      server: getServer(),
      auth: authenticatedRequest
    })

    await runAxeChecks(document.documentElement)
  })

  it('should have no HTML accessibility issues with the full calculation breakdown', async () => {
    mswServer.use(
      http.get(quotesEndpoint, () =>
        HttpResponse.json([quoteWithLevyBreakdownFixture])
      )
    )

    const document = await loadPage({
      requestUrl: '/quote/NRL-000001',
      server: getServer(),
      auth: authenticatedRequest
    })

    await runAxeChecks(document.documentElement)
  })

  it('should have no HTML accessibility issues with the levy calculation history table', async () => {
    mswServer.use(
      http.get(quotesEndpoint, () =>
        HttpResponse.json([quoteWithLevyHistoryFixture])
      )
    )

    const document = await loadPage({
      requestUrl: '/quote/NRL-000001',
      server: getServer(),
      auth: authenticatedRequest
    })

    await runAxeChecks(document.documentElement)
  })

  it.each([
    { case: 'several LPAs', quote: quoteWithTwoLpasFixture },
    { case: 'no LPAs recorded', quote: quoteWithoutLpasFixture }
  ])(
    'should have no HTML accessibility issues with $case',
    async ({ quote }) => {
      mswServer.use(http.get(quotesEndpoint, () => HttpResponse.json([quote])))

      const document = await loadPage({
        requestUrl: '/quote/NRL-000001',
        server: getServer(),
        auth: authenticatedRequest
      })

      await runAxeChecks(document.documentElement)
    }
  )
})
