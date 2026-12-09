// @vitest-environment jsdom
import { HttpResponse } from 'msw'
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { captureRequests } from '#/test-utils/msw-capture.js'
import { submitForm } from '#/test-utils/submit-form.js'
import {
  loadPage,
  loadPageWithCookie,
  authenticatedRequest
} from '#/test-utils/load-page.js'
import { runAxeChecks } from '#/test-utils/axe-helper.js'
import { config } from '#/config/config.js'
import {
  ssclTestExchangeResult,
  ssclTestFilename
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
    ['/sscl-file-exchange?notification=sscl-test-file-too-large']
  ])('%s should have no HTML accessibility issues', async (requestUrl) => {
    const document = await loadPage({
      requestUrl,
      server: getServer(),
      auth: authenticatedRequest
    })

    await runAxeChecks(document.documentElement)
  })

  it('has no HTML accessibility issues when showing the files received', async () => {
    captureRequests({
      mswServer,
      method: 'post',
      url: `${config.get('backend.apiUrl')}/sftp/test-file`,
      respond: () =>
        HttpResponse.json(ssclTestExchangeResult({ content: true }))
    })
    const { response, cookie } = await submitForm({
      server: getServer(),
      url: '/sscl-file-exchange/test-file',
      payload: {},
      auth: authenticatedRequest
    })

    const { document } = await loadPageWithCookie({
      requestUrl: response.headers.location,
      server: getServer(),
      cookie,
      auth: authenticatedRequest
    })

    await runAxeChecks(document.documentElement)
  })
})
