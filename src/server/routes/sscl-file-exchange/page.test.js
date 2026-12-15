// @vitest-environment jsdom
import {
  getAllByRole,
  getByRole,
  getByLabelText,
  queryByRole
} from '@testing-library/dom'
import { HttpResponse } from 'msw'
import { setupTestServer } from '#/test-utils/setup-test-server.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import {
  loadPage,
  loadPageWithCookie,
  authenticatedRequest
} from '#/test-utils/load-page.js'
import { submitForm } from '#/test-utils/submit-form.js'
import { submitMultipartForm } from '#/test-utils/submit-multipart-form.js'
import { captureRequests } from '#/test-utils/msw-capture.js'
import {
  backendSsclTestFileEndpoint as backendTestFileEndpoint,
  backendSsclTestPullEndpoint as backendTestPullEndpoint,
  collectSsclFilesAndLoadPage,
  sendSsclTestFileAndLoadPage
} from '#/test-utils/send-sscl-test-file.js'
import {
  ssclTestCustomerUpload,
  ssclTestExchangeResult as exchangeResult,
  ssclTestFilename as sentFilename,
  ssclTestPullResult as pullResult,
  ssclTestReplyContent as replyContent,
  ssclTestReplyFilename as replyFilename
} from '#/test-utils/fixtures/sscl-test-exchange.js'

const pagePath = '/sscl-file-exchange'
const testFilePath = '/sscl-file-exchange/test-file'
const collectFilesPath = '/sscl-file-exchange/collect-files'

const mswServer = setupMswServer()

const receivedHeading = 'Files received from SSCL'
const invoiceFileType = 'NRLINV'
const customerFileType = 'NRLCUST'

describe('SSCL file exchange page', () => {
  const getServer = setupTestServer()

  it('offers a choice of test file type, invoice first, and an optional file to upload', async () => {
    const document = await loadPage({
      requestUrl: pagePath,
      server: getServer(),
      auth: authenticatedRequest
    })

    expect(getByRole(document, 'radio', { name: 'Invoice' })).toBeChecked()
    expect(getByRole(document, 'radio', { name: 'Customer' })).not.toBeChecked()
    expect(getByLabelText(document, 'Test file (optional)')).toHaveAttribute(
      'type',
      'file'
    )
    expect(
      getByRole(document, 'button', { name: 'Send SSCL test file' }).form
    ).toHaveAttribute('enctype', 'multipart/form-data')
  })

  it('sends the uploaded file to the backend, base64 encoded, with the type chosen', async () => {
    const requests = captureRequests({
      mswServer,
      method: 'post',
      url: backendTestFileEndpoint,
      respond: () => HttpResponse.json(exchangeResult())
    })
    const file = ssclTestCustomerUpload

    const response = (
      await submitMultipartForm({
        server: getServer(),
        url: testFilePath,
        auth: authenticatedRequest,
        fields: { fileType: customerFileType },
        files: { testFile: file }
      })
    ).response

    expect(response.statusCode).toBe(303)
    expect(JSON.parse(requests[0].body)).toEqual({
      fileType: customerFileType,
      content: file.toString('base64')
    })
  })

  it('keeps the file type sent chosen after the redirect', async () => {
    captureRequests({
      mswServer,
      method: 'post',
      url: backendTestFileEndpoint,
      respond: () => HttpResponse.json(exchangeResult())
    })
    const { response, cookie } = await submitMultipartForm({
      server: getServer(),
      url: testFilePath,
      auth: authenticatedRequest,
      fields: { fileType: customerFileType }
    })

    const { document } = await loadPageWithCookie({
      requestUrl: response.headers.location,
      server: getServer(),
      cookie,
      auth: authenticatedRequest
    })

    expect(getByRole(document, 'radio', { name: 'Customer' })).toBeChecked()
    expect(getByRole(document, 'radio', { name: 'Invoice' })).not.toBeChecked()
  })

  it('asks the backend for a dummy file when no file is chosen', async () => {
    const requests = captureRequests({
      mswServer,
      method: 'post',
      url: backendTestFileEndpoint,
      respond: () => HttpResponse.json(exchangeResult())
    })

    await submitMultipartForm({
      server: getServer(),
      url: testFilePath,
      auth: authenticatedRequest,
      fields: { fileType: invoiceFileType },
      files: { testFile: Buffer.alloc(0) }
    })

    expect(JSON.parse(requests[0].body)).toEqual({ fileType: invoiceFileType })
  })

  it('sends nothing to the backend when the file is over 1 MB, and says why', async () => {
    const requests = captureRequests({
      mswServer,
      method: 'post',
      url: backendTestFileEndpoint,
      respond: () => HttpResponse.json(exchangeResult())
    })

    const response = (
      await submitMultipartForm({
        server: getServer(),
        url: testFilePath,
        auth: authenticatedRequest,
        fields: { fileType: invoiceFileType },
        files: { testFile: Buffer.alloc(1024 * 1024 + 1, 'a') }
      })
    ).response

    expect(requests).toHaveLength(0)
    expect(response.headers.location).toBe(
      `${pagePath}?notification=sscl-test-file-too-large`
    )
  })

  it('rejects an unknown file type', async () => {
    const response = (
      await submitMultipartForm({
        server: getServer(),
        url: testFilePath,
        auth: authenticatedRequest,
        fields: { fileType: 'NRLPAY' },
        files: { testFile: Buffer.alloc(0) }
      })
    ).response

    expect(response.statusCode).toBe(400)
  })

  it('shows the content of the files received once, after the redirect', async () => {
    const first = await sendSsclTestFileAndLoadPage({
      mswServer,
      server: getServer(),
      result: exchangeResult({ content: true })
    })
    const second = await loadPageWithCookie({
      requestUrl: first.location,
      server: getServer(),
      cookie: first.cookie,
      auth: authenticatedRequest
    })

    expect(
      getByRole(first.document, 'heading', { name: receivedHeading })
    ).toBeInTheDocument()
    expect(
      getByRole(first.document, 'region', {
        name: `Content of ${replyFilename}`
      }).textContent
    ).toBe(replyContent)
    expect(second.document.body).not.toHaveTextContent(receivedHeading)
  })

  it('shows no received files section when the backend returns no content', async () => {
    const { document } = await sendSsclTestFileAndLoadPage({
      mswServer,
      server: getServer(),
      result: exchangeResult()
    })

    expect(document.body).not.toHaveTextContent(receivedHeading)
  })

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
      'The SSCL test file exchange is switched off in this environment.'
    ],
    [
      'a customer file sent',
      '?notification=sscl-test-file-sent&filename=rainv_NRLCUST_20261109173005.dat.pgp&received=0',
      'SSCL test file rainv_NRLCUST_20261109173005.dat.pgp sent to SSCL. 0 files received and verified.'
    ],
    [
      'a file over the size limit',
      '?notification=sscl-test-file-too-large',
      'The test file must be 1 MB or smaller. Nothing was sent to SSCL.'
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

  describe('collecting files from SSCL', () => {
    it('offers a collect button with a CSRF token, in a form of its own', async () => {
      const document = await loadPage({
        requestUrl: pagePath,
        server: getServer(),
        auth: authenticatedRequest
      })

      const button = getByRole(document, 'button', {
        name: 'Collect files from SSCL'
      })
      expect(button).toHaveAttribute('data-prevent-double-click', 'true')
      expect(button.form).toHaveAttribute('action', collectFilesPath)
      expect(
        button.form.querySelector('input[name="csrfToken"]')
      ).toBeInTheDocument()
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

      const { response } = await submitForm({
        server: getServer(),
        url: collectFilesPath,
        payload: {},
        auth: authenticatedRequest
      })

      expect(testFileRequests).toHaveLength(0)
      expect(pullRequests).toHaveLength(1)
      expect(pullRequests[0].body).toBeUndefined()
      expect(response.statusCode).toBe(303)
      expect(response.headers.location).toBe(
        `${pagePath}?notification=sscl-files-collected&received=2`
      )
    })

    it('shows the content of the files collected after the redirect', async () => {
      const { document } = await collectSsclFilesAndLoadPage({
        mswServer,
        server: getServer(),
        result: pullResult({ content: true })
      })

      expect(getByRole(document, 'alert')).toHaveTextContent(
        'Nothing sent to SSCL. 2 files received and verified.'
      )
      expect(
        getByRole(document, 'region', { name: `Content of ${replyFilename}` })
          .textContent
      ).toBe(replyContent)
    })

    it('shows every file collected, each under its own name', async () => {
      const otherFilename = 'SSCL_OTHER.pgp'
      const otherContent = 'REPORT|NRL|second\n'
      const { pulled } = pullResult({ content: true })
      const result = {
        ok: true,
        pulled: {
          ...pulled,
          files: [
            pulled.files[0],
            {
              ...pulled.files[1],
              content: otherContent,
              contentTruncated: false
            }
          ]
        }
      }

      const { document } = await collectSsclFilesAndLoadPage({
        mswServer,
        server: getServer(),
        result
      })

      expect(
        getAllByRole(document, 'heading', { level: 3 }).map(
          (heading) => heading.textContent
        )
      ).toEqual([replyFilename, otherFilename])
      expect(
        getByRole(document, 'region', { name: `Content of ${replyFilename}` })
          .textContent
      ).toBe(replyContent)
      expect(
        getByRole(document, 'region', { name: `Content of ${otherFilename}` })
          .textContent
      ).toBe(otherContent)
    })

    it.each([
      [
        'the pull failed',
        () => HttpResponse.json(pullResult({ pullOk: false })),
        `${pagePath}?notification=sscl-test-file-problem&failed=pull`
      ],
      [
        'the backend reports success without the files pulled',
        () => HttpResponse.json({ ok: true, pulled: { ok: true } }),
        `${pagePath}?notification=sscl-collect-files-error`
      ],
      [
        'the backend test routes are switched off',
        () => new HttpResponse(null, { status: 404 }),
        `${pagePath}?notification=sscl-test-file-disabled`
      ],
      [
        'the backend errors',
        () => new HttpResponse(null, { status: 500 }),
        `${pagePath}?notification=sscl-collect-files-error`
      ],
      [
        'the backend cannot be reached',
        () => HttpResponse.error(),
        `${pagePath}?notification=sscl-collect-files-error`
      ]
    ])('reports when %s', async (_case, respond, location) => {
      captureRequests({
        mswServer,
        method: 'post',
        url: backendTestPullEndpoint,
        respond
      })

      const { response } = await submitForm({
        server: getServer(),
        url: collectFilesPath,
        payload: {},
        auth: authenticatedRequest
      })

      expect(response.statusCode).toBe(303)
      expect(response.headers.location).toBe(location)
    })

    it.each([
      [
        'one file collected',
        '?notification=sscl-files-collected&received=1',
        'Nothing sent to SSCL. 1 file received and verified.'
      ],
      [
        'no files collected',
        '?notification=sscl-files-collected&received=0',
        'Nothing sent to SSCL. 0 files received and verified.'
      ],
      [
        'a collect error',
        '?notification=sscl-collect-files-error',
        'Failed to collect files from SSCL. Check the logs for details.'
      ]
    ])('announces the outcome for %s', async (_case, query, text) => {
      const document = await loadPage({
        requestUrl: `${pagePath}${query}`,
        server: getServer(),
        auth: authenticatedRequest
      })

      expect(getByRole(document, 'alert')).toHaveTextContent(text)
    })

    it('shows no success banner without a received count', async () => {
      const document = await loadPage({
        requestUrl: `${pagePath}?notification=sscl-files-collected`,
        server: getServer(),
        auth: authenticatedRequest
      })

      expect(document.body).not.toHaveTextContent('received and verified')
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
})
