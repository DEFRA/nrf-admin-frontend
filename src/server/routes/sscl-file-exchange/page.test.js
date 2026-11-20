// @vitest-environment jsdom
import { getByRole } from '@testing-library/dom'
import { http, HttpResponse } from 'msw'
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { loadPage, authenticatedRequest } from '#/test-utils/load-page.js'
import { config } from '#/config/config.js'
import {
  ssclTestExchangeResult as exchangeResult,
  ssclTestFilename as sentFilename
} from '#/test-utils/fixtures/sscl-test-exchange.js'

const pagePath = '/sscl-file-exchange'
const testFilePath = '/sscl-file-exchange/test-file'
const backendTestFileEndpoint = `${config.get('backend.apiUrl')}/sftp/test-file`

const mswServer = setupMswServer()

const stubBackend = (resolver) =>
  mswServer.use(http.post(backendTestFileEndpoint, resolver))

describe('SSCL file exchange page', () => {
  const getServer = setupTestServer()

  const loadExchangePage = (query = '') =>
    loadPage({
      requestUrl: `${pagePath}${query}`,
      server: getServer(),
      auth: authenticatedRequest
    })

  const postTestFile = () =>
    getServer().inject({
      method: 'POST',
      url: testFilePath,
      payload: {},
      auth: authenticatedRequest
    })

  it('renders the heading and a send button with a CSRF token', async () => {
    const document = await loadExchangePage()

    expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
      'SSCL file exchange'
    )
    expect(
      getByRole(document, 'button', { name: 'Send SSCL test file' })
    ).toHaveAttribute('data-prevent-double-click', 'true')
    expect(
      document.querySelector(
        `form[action="${testFilePath}"] input[name="csrfToken"]`
      )
    ).toBeInTheDocument()
  })

  it.each([
    [
      'MOVEit',
      false,
      `${pagePath}?notification=sscl-test-file-sent&filename=${sentFilename}&received=2`
    ],
    [
      'the mock SSCL',
      true,
      `${pagePath}?notification=sscl-test-file-sent&filename=${sentFilename}&received=2&mock=true`
    ]
  ])(
    'asks the backend to exchange test files with %s and reports success',
    async (_target, mock, location) => {
      stubBackend(() => HttpResponse.json(exchangeResult({ mock })))

      const response = await postTestFile()

      expect(response.statusCode).toBe(303)
      expect(response.headers.location).toBe(location)
    }
  )

  it.each([
    [
      'pulling failed',
      () => HttpResponse.json(exchangeResult({ pullOk: false })),
      `${pagePath}?notification=sscl-test-file-problem&failed=pull`
    ],
    [
      'pushing and pulling failed',
      () => HttpResponse.json(exchangeResult({ pushOk: false, pullOk: false })),
      `${pagePath}?notification=sscl-test-file-problem&failed=push%2Cpull`
    ],
    [
      'listing the push folder failed',
      () =>
        HttpResponse.json({
          ...exchangeResult(),
          ok: false,
          pushFolder: { ok: false }
        }),
      `${pagePath}?notification=sscl-test-file-problem&failed=list`
    ],
    [
      'the backend returns no body',
      () => new HttpResponse(null, { status: 200 }),
      `${pagePath}?notification=sscl-test-file-error`
    ],
    [
      'the backend reports success without a filename',
      () =>
        HttpResponse.json({
          ...exchangeResult(),
          pushed: { ok: true }
        }),
      `${pagePath}?notification=sscl-test-file-error`
    ],
    [
      'the backend test route is switched off',
      () => new HttpResponse(null, { status: 404 }),
      `${pagePath}?notification=sscl-test-file-disabled`
    ],
    [
      'the backend errors',
      () => new HttpResponse(null, { status: 500 }),
      `${pagePath}?notification=sscl-test-file-error`
    ]
  ])('reports when %s', async (_case, resolver, location) => {
    stubBackend(resolver)

    const response = await postTestFile()

    expect(response.statusCode).toBe(303)
    expect(response.headers.location).toBe(location)
  })

  it.each([
    [
      `?notification=sscl-test-file-sent&filename=${sentFilename}&received=1`,
      `SSCL test file ${sentFilename} sent to SSCL. 1 file received and verified.`
    ],
    [
      `?notification=sscl-test-file-sent&filename=${sentFilename}&received=2&mock=true`,
      `SSCL test file ${sentFilename} sent to the mock SSCL. 2 files received and verified.`
    ],
    [
      '?notification=sscl-test-file-problem&failed=push,pull',
      "The SSCL test file exchange had a problem with pushing the test file and pulling SSCL's files. Check the backend logs for details."
    ],
    [
      '?notification=sscl-test-file-problem',
      'The SSCL test file exchange had a problem. Check the backend logs for details.'
    ],
    [
      '?notification=sscl-test-file-disabled',
      'Sending SSCL test files is switched off in this environment.'
    ],
    [
      '?notification=sscl-test-file-error',
      'Failed to send the SSCL test file. Check the logs for details.'
    ]
  ])('shows the banner for %s', async (query, text) => {
    const document = await loadExchangePage(query)

    expect(document.body).toHaveTextContent(text)
  })

  it('shows no success banner without a filename', async () => {
    const document = await loadExchangePage('?notification=sscl-test-file-sent')

    expect(document.body).not.toHaveTextContent('received and verified')
  })

  it('sends a signed-out user to sign in without calling the backend', async () => {
    const backendCalled = vi.fn()
    stubBackend(() => {
      backendCalled()
      return HttpResponse.json(exchangeResult())
    })

    const response = await getServer().inject({
      method: 'POST',
      url: testFilePath,
      payload: {}
    })

    expect(response.statusCode).toBe(302)
    expect(response.headers.location).toMatch(/^\/sign-in/)
    expect(backendCalled).not.toHaveBeenCalled()
  })

  it.each([
    ['a filename that is not an NRF test file', 'filename=<script>'],
    ['an unknown failed step', 'failed=push,delete'],
    ['an unknown notification', 'notification=quote-deleted']
  ])('rejects %s', async (_case, param) => {
    const response = await getServer().inject({
      method: 'GET',
      url: `${pagePath}?${param}`,
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(400)
  })
})
