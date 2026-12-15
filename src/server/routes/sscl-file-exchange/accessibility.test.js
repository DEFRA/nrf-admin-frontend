// @vitest-environment jsdom
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import {
  collectSsclFilesAndLoadPage,
  sendSsclTestFileAndLoadPage
} from '#/test-utils/send-sscl-test-file.js'
import { loadPage, authenticatedRequest } from '#/test-utils/load-page.js'
import { runAxeChecks } from '#/test-utils/axe-helper.js'
import { ssclNotifications } from './constants.js'
import {
  ssclTestExchangeResult,
  ssclTestFilename,
  ssclTestPullResult
} from '#/test-utils/fixtures/sscl-test-exchange.js'

const mswServer = setupMswServer()

describe('SSCL file exchange page accessibility checks', () => {
  const getServer = setupTestServer()

  it.each([
    ['/sscl-file-exchange'],
    [
      `/sscl-file-exchange?notification=sscl-test-file-sent&filename=${ssclTestFilename}&received=1`
    ],
    ['/sscl-file-exchange?notification=sscl-test-file-problem&failed=pull'],
    ['/sscl-file-exchange?notification=sscl-test-file-disabled'],
    ['/sscl-file-exchange?notification=sscl-test-file-error'],
    ['/sscl-file-exchange?notification=sscl-test-file-too-large'],
    [
      `/sscl-file-exchange?notification=${ssclNotifications.collected}&received=1`
    ],
    [`/sscl-file-exchange?notification=${ssclNotifications.collectError}`]
  ])('%s should have no HTML accessibility issues', async (requestUrl) => {
    const document = await loadPage({
      requestUrl,
      server: getServer(),
      auth: authenticatedRequest
    })

    await runAxeChecks(document.documentElement)
  })

  it('has no HTML accessibility issues when showing the files received', async () => {
    const { document } = await sendSsclTestFileAndLoadPage({
      mswServer,
      server: getServer(),
      result: ssclTestExchangeResult({ content: true })
    })

    await runAxeChecks(document.documentElement)
  })

  it('has no HTML accessibility issues when showing the files collected', async () => {
    const { document } = await collectSsclFilesAndLoadPage({
      mswServer,
      server: getServer(),
      result: ssclTestPullResult({ content: true })
    })

    await runAxeChecks(document.documentElement)
  })
})
