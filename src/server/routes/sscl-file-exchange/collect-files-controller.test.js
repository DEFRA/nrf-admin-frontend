import { HttpResponse } from 'msw'
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { submitForm } from '#/test-utils/submit-form.js'
import { captureRequests } from '#/test-utils/msw-capture.js'
import {
  backendSsclTestFileEndpoint as backendTestFileEndpoint,
  backendSsclTestPullEndpoint as backendTestPullEndpoint,
  submitCollectFilesForm
} from '#/test-utils/send-sscl-test-file.js'
import {
  ssclTestExchangeResult as exchangeResult,
  ssclTestPullResult as pullResult,
  ssclTestPullWithoutFiles
} from '#/test-utils/fixtures/sscl-test-exchange.js'

const mswServer = setupMswServer()

const collectFilesPath = '/sscl-file-exchange/collect-files'
const collectErrorPage =
  '/sscl-file-exchange?notification=sscl-collect-files-error'

describe('ssclCollectFilesController', () => {
  const getServer = setupTestServer()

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

    const { response } = await submitCollectFilesForm({ server: getServer() })

    expect(testFileRequests).toHaveLength(0)
    expect(pullRequests).toHaveLength(1)
    expect(pullRequests[0].body).toBeUndefined()
    expect(response.statusCode).toBe(303)
    expect(response.headers.location).toBe(
      '/sscl-file-exchange?notification=sscl-files-collected&received=2'
    )
  })

  it.each([
    [
      'the pull failed',
      () => HttpResponse.json(pullResult({ pullOk: false })),
      '/sscl-file-exchange?notification=sscl-test-file-problem&failed=pull'
    ],
    [
      'the backend reports success without the files pulled',
      () => HttpResponse.json(ssclTestPullWithoutFiles),
      collectErrorPage
    ],
    [
      'the backend test routes are switched off',
      () => new HttpResponse(null, { status: 404 }),
      '/sscl-file-exchange?notification=sscl-test-file-disabled'
    ],
    [
      'the backend errors',
      () => new HttpResponse(null, { status: 500 }),
      collectErrorPage
    ],
    [
      'the backend cannot be reached',
      () => HttpResponse.error(),
      collectErrorPage
    ]
  ])('reports when %s', async (_case, respond, location) => {
    captureRequests({
      mswServer,
      method: 'post',
      url: backendTestPullEndpoint,
      respond
    })

    const { response } = await submitCollectFilesForm({ server: getServer() })

    expect(response.statusCode).toBe(303)
    expect(response.headers.location).toBe(location)
  })

  it('refuses a form with fields, without calling the backend', async () => {
    const requests = captureRequests({
      mswServer,
      method: 'post',
      url: backendTestPullEndpoint,
      respond: () => HttpResponse.json(pullResult())
    })

    const { response } = await submitCollectFilesForm({
      server: getServer(),
      payload: { fileType: 'NRLINV' }
    })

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
      url: collectFilesPath,
      payload: {}
    })

    expect(response.statusCode).toBe(302)
    expect(response.headers.location).toMatch(/^\/sign-in/)
    expect(requests).toHaveLength(0)
  })
})
