// @vitest-environment jsdom
import { getByRole, queryByRole } from '@testing-library/dom'
import { HttpResponse } from 'msw'
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { loadPage, authenticatedRequest } from '#/test-utils/load-page.js'
import { submitForm } from '#/test-utils/submit-form.js'
import { captureRequests } from '#/test-utils/msw-capture.js'
import { config } from '#/config/config.js'
import {
  ssclTestExchangeResult as exchangeResult,
  ssclTestFilename as sentFilename
} from '#/test-utils/fixtures/sscl-test-exchange.js'

const pagePath = '/sscl-file-exchange'
const testFilePath = '/sscl-file-exchange/test-file'
const backendTestFileEndpoint = `${config.get('backend.apiUrl')}/sftp/test-file`

const mswServer = setupMswServer()

describe('SSCL file exchange page', () => {
  const getServer = setupTestServer()

  it('renders the heading and a send button with a CSRF token', async () => {
    const document = await loadPage({
      requestUrl: pagePath,
      server: getServer(),
      auth: authenticatedRequest
    })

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
    expect(queryByRole(document, 'alert')).not.toBeInTheDocument()
  })

  it('asks the backend to exchange test files with SSCL and reports success', async () => {
    const requests = captureRequests({
      mswServer,
      method: 'post',
      url: backendTestFileEndpoint,
      respond: () => HttpResponse.json(exchangeResult())
    })

    const { response } = await submitForm({
      server: getServer(),
      url: testFilePath,
      payload: {},
      auth: authenticatedRequest
    })

    expect(requests).toHaveLength(1)
    expect(response.statusCode).toBe(303)
    expect(response.headers.location).toBe(
      `${pagePath}?notification=sscl-test-file-sent&filename=${sentFilename}&received=2`
    )
  })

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
      'the exchange failed but no step did',
      () => HttpResponse.json({ ...exchangeResult(), ok: false }),
      `${pagePath}?notification=sscl-test-file-problem`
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
    ],
    [
      'the backend cannot be reached',
      () => HttpResponse.error(),
      `${pagePath}?notification=sscl-test-file-error`
    ]
  ])('reports when %s', async (_case, respond, location) => {
    captureRequests({
      mswServer,
      method: 'post',
      url: backendTestFileEndpoint,
      respond
    })

    const { response } = await submitForm({
      server: getServer(),
      url: testFilePath,
      payload: {},
      auth: authenticatedRequest
    })

    expect(response.statusCode).toBe(303)
    expect(response.headers.location).toBe(location)
  })

  it.each([
    [
      'one file received',
      `?notification=sscl-test-file-sent&filename=${sentFilename}&received=1`,
      `SSCL test file ${sentFilename} sent to SSCL. 1 file received and verified.`
    ],
    [
      'two files received',
      `?notification=sscl-test-file-sent&filename=${sentFilename}&received=2`,
      `SSCL test file ${sentFilename} sent to SSCL. 2 files received and verified.`
    ],
    [
      'a problem with named steps',
      '?notification=sscl-test-file-problem&failed=push,pull',
      "The SSCL test file exchange had a problem with pushing the test file and pulling SSCL's files. Check the backend logs for details."
    ],
    [
      'a problem with no named step',
      '?notification=sscl-test-file-problem',
      'The SSCL test file exchange had a problem. Check the backend logs for details.'
    ],
    [
      'the test route switched off',
      '?notification=sscl-test-file-disabled',
      'Sending SSCL test files is switched off in this environment.'
    ],
    [
      'a backend error',
      '?notification=sscl-test-file-error',
      'Failed to send the SSCL test file. Check the logs for details.'
    ]
  ])('announces the outcome for %s', async (_case, query, text) => {
    const document = await loadPage({
      requestUrl: `${pagePath}${query}`,
      server: getServer(),
      auth: authenticatedRequest
    })

    expect(getByRole(document, 'alert')).toHaveTextContent(text)
  })

  it.each([
    ['a filename', 'received=2'],
    ['a received count', `filename=${sentFilename}`]
  ])('shows no success banner without %s', async (_case, param) => {
    const document = await loadPage({
      requestUrl: `${pagePath}?notification=sscl-test-file-sent&${param}`,
      server: getServer(),
      auth: authenticatedRequest
    })

    expect(document.body).not.toHaveTextContent('received and verified')
  })

  it('sends a signed-out user to sign in without calling the backend', async () => {
    const requests = captureRequests({
      mswServer,
      method: 'post',
      url: backendTestFileEndpoint,
      respond: () => HttpResponse.json(exchangeResult())
    })

    const { response } = await submitForm({
      server: getServer(),
      url: testFilePath,
      payload: {}
    })

    expect(response.statusCode).toBe(302)
    expect(response.headers.location).toMatch(/^\/sign-in/)
    expect(requests).toHaveLength(0)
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
