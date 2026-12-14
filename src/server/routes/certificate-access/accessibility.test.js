// @vitest-environment jsdom
import { http, HttpResponse } from 'msw'
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { loadPage } from '#/test-utils/load-page.js'
import { runAxeChecks } from '#/test-utils/axe-helper.js'
import {
  newerAccess,
  olderAccess
} from '#/test-utils/fixtures/certificate-access.js'
import { signedInStaff } from '#/test-utils/fixtures/base-prices.js'
import { config } from '#/config/config.js'

setupMswServer(
  http.get(`${config.get('backend.apiUrl')}/internal-staff-access`, () =>
    HttpResponse.json([newerAccess, olderAccess])
  )
)

describe.each([
  ['commitment certificate access page', '/certificate-access'],
  [
    'commitment certificate access page with a notification',
    '/certificate-access?notification=access-error'
  ],
  ['add email address page', '/certificate-access/add'],
  ['remove email address page', `/certificate-access/${newerAccess.id}/remove`]
])('The %s accessibility checks', (_name, requestUrl) => {
  const getServer = setupTestServer()

  it('should have no HTML accessibility issues', async () => {
    const document = await loadPage({
      requestUrl,
      server: getServer(),
      auth: signedInStaff
    })

    await runAxeChecks(document.documentElement)
  })
})
