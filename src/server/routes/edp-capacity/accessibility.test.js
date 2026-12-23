// @vitest-environment jsdom
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { loadPage } from '#/test-utils/load-page.js'
import { runAxeChecks } from '#/test-utils/axe-helper.js'
import { signedInStaff } from '#/test-utils/fixtures/base-prices.js'
import { testEdp } from '#/test-utils/fixtures/edps.js'
import { edpCapacityHandlers } from '#/test-utils/stub-edp-capacity.js'

setupMswServer(...edpCapacityHandlers())

describe.each([
  ['EDP capacity page', '/edp-capacity'],
  [
    'EDP capacity page with a notification',
    '/edp-capacity?notification=capacity-error'
  ],
  ['change EDP capacity page', `/edp-capacity/${testEdp.id}/change`]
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
