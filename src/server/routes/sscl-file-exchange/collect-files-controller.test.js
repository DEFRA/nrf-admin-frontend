import { HttpResponse } from 'msw'
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { authenticatedRequest } from '#/test-utils/load-page.js'
import { submitForm } from '#/test-utils/submit-form.js'
import { captureRequests } from '#/test-utils/msw-capture.js'
import {
  backendSsclTestFileEndpoint as backendTestFileEndpoint,
  backendSsclTestPullEndpoint as backendTestPullEndpoint
} from '#/test-utils/send-sscl-test-file.js'
import {
  ssclTestExchangeResult as exchangeResult,
  ssclTestPullResult as pullResult,
  ssclTestPullWithoutFiles
} from '#/test-utils/fixtures/sscl-test-exchange.js'
import {
  ssclCollectFilesPath,
  ssclFileExchangePath,
  ssclNotifications
} from './constants.js'

const mswServer = setupMswServer()

const pageWith = (query) => `${ssclFileExchangePath}?${query}`

describe('ssclCollectFilesController', () => {
  const getServer = setupTestServer()

  /**
   * Sends the collect files form, signed in.
   * @param {Record<string, unknown>} [payload] - the form fields
   */
  const collect = (payload = {}) =>
    submitForm({
      server: getServer(),
      url: ssclCollectFilesPath,
      payload,
      auth: authenticatedRequest
    })

  it('asks the backend only to pull, with no body, and reports what was received', async () => {
    const testFileRequests = captureRequests({
      mswServer,
      method: 'post',
      url: backendTestFileEndpoint,
      respond: () => HttpResponse.json(exchangeResult())
    })
    const pullRequests = captureRequests({
      mswServer,
      method: 'post',
      url: backendTestPullEndpoint,
      respond: () => HttpResponse.json(pullResult())
    })

    const { response } = await collect()

    expect(testFileRequests).toHaveLength(0)
    expect(pullRequests).toHaveLength(1)
    expect(pullRequests[0].body).toBeUndefined()
    expect(response.statusCode).toBe(303)
    expect(response.headers.location).toBe(
      pageWith(`notification=${ssclNotifications.collected}&received=2`)
    )
  })

  it.each([
    [
      'the pull failed',
      () => HttpResponse.json(pullResult({ pullOk: false })),
      `notification=${ssclNotifications.problem}&failed=pull`
    ],
    [
      'the backend reports success without the files pulled',
      () => HttpResponse.json(ssclTestPullWithoutFiles),
      `notification=${ssclNotifications.collectError}`
    ],
    [
      'the backend test routes are switched off',
      () => new HttpResponse(null, { status: 404 }),
      `notification=${ssclNotifications.disabled}`
    ],
    [
      'the backend errors',
      () => new HttpResponse(null, { status: 500 }),
      `notification=${ssclNotifications.collectError}`
    ],
    [
      'the backend cannot be reached',
      () => HttpResponse.error(),
      `notification=${ssclNotifications.collectError}`
    ]
  ])('reports when %s', async (_case, respond, query) => {
    captureRequests({
      mswServer,
      method: 'post',
      url: backendTestPullEndpoint,
      respond
    })

    const { response } = await collect()

    expect(response.statusCode).toBe(303)
    expect(response.headers.location).toBe(pageWith(query))
  })

  it('refuses a form with fields, without calling the backend', async () => {
    const requests = captureRequests({
      mswServer,
      method: 'post',
      url: backendTestPullEndpoint,
      respond: () => HttpResponse.json(pullResult())
    })

    const { response } = await collect({ fileType: 'NRLINV' })

    expect(response.statusCode).toBe(400)
    expect(requests).toHaveLength(0)
  })

  it('sends a signed-out user to sign in without calling the backend', async () => {
    const requests = captureRequests({
      mswServer,
      method: 'post',
      url: backendTestPullEndpoint,
      respond: () => HttpResponse.json(pullResult())
    })

    const { response } = await submitForm({
      server: getServer(),
      url: ssclCollectFilesPath,
      payload: {}
    })

    expect(response.statusCode).toBe(302)
    expect(response.headers.location).toMatch(/^\/sign-in/)
    expect(requests).toHaveLength(0)
  })
})
