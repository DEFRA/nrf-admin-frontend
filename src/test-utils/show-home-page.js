import { http, HttpResponse } from 'msw'
import { config } from '#/config/config.js'
import { authenticatedRequest, loadPage } from './load-page.js'

/**
 * Puts the home page's body, as the server renders it for these quotes, on
 * the global `document`, for a test that runs client-side script over it.
 * Needs the jsdom test environment.
 *
 * @param {object} params
 * @param {import('@hapi/hapi').Server} params.server
 * @param {ReturnType<typeof import('./setup-msw-server.js').setupMswServer>} params.mswServer
 * @param {Array<Partial<import('#/server/common/types/quote.js').Quote>>} params.quotes - what the backend's GET /quotes returns
 * @returns {Promise<void>}
 */
export const showHomePage = async ({ server, mswServer, quotes }) => {
  mswServer.use(
    http.get(`${config.get('backend.apiUrl')}/quotes`, () =>
      HttpResponse.json(quotes)
    )
  )
  const page = await loadPage({
    requestUrl: '/',
    server,
    auth: authenticatedRequest
  })
  document.body.innerHTML = page.body.innerHTML
}
