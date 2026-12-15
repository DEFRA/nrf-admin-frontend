import { HttpResponse } from 'msw'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { captureRequests } from '#/test-utils/msw-capture.js'
import { backendSsclTestPullEndpoint } from '#/test-utils/send-sscl-test-file.js'
import {
  ssclTestPullResult as pullResult,
  ssclTestPullWithoutFiles,
  ssclTestReplyContent as replyContent,
  ssclTestReplyFilename as replyFilename
} from '#/test-utils/fixtures/sscl-test-exchange.js'
import { ssclTestPullSchema } from './schemas.js'
import {
  callSsclBackend,
  countReceived,
  flashReceivedFiles,
  redirectToPage
} from './sscl-backend.js'

const mswServer = setupMswServer()

const errorNotification = 'test-error'

const testPullCall = {
  endpointPath: '/sftp/test-pull',
  timeoutMs: 1000,
  schema: ssclTestPullSchema,
  errorNotification
}

describe('callSsclBackend', () => {
  it('returns the backend response once it matches the schema', async () => {
    captureRequests({
      mswServer,
      method: 'post',
      url: backendSsclTestPullEndpoint,
      respond: () => HttpResponse.json(pullResult())
    })

    expect(await callSsclBackend(testPullCall)).toEqual({
      result: pullResult()
    })
  })

  it.each([
    ['with no payload, sends no body', undefined, undefined],
    [
      'sends the payload given as JSON',
      { fileType: 'NRLINV' },
      '{"fileType":"NRLINV"}'
    ]
  ])('%s', async (_case, payload, body) => {
    const requests = captureRequests({
      mswServer,
      method: 'post',
      url: backendSsclTestPullEndpoint,
      respond: () => HttpResponse.json(pullResult())
    })

    await callSsclBackend({ ...testPullCall, payload })

    expect(requests[0].body).toBe(body)
  })

  it.each([
    [
      'switched off when the route is not found',
      () => new HttpResponse(null, { status: 404 }),
      'sscl-test-file-disabled'
    ],
    [
      'the error notification when the backend errors',
      () => new HttpResponse(null, { status: 500 }),
      errorNotification
    ],
    [
      'the error notification when the backend cannot be reached',
      () => HttpResponse.error(),
      errorNotification
    ],
    [
      'the error notification when the response does not match the schema',
      () => HttpResponse.json(ssclTestPullWithoutFiles),
      errorNotification
    ]
  ])('reports %s', async (_case, respond, notification) => {
    captureRequests({
      mswServer,
      method: 'post',
      url: backendSsclTestPullEndpoint,
      respond
    })

    expect(await callSsclBackend(testPullCall)).toEqual({ notification })
  })
})

describe('countReceived', () => {
  it('counts only the files received', () => {
    expect(countReceived(pullResult({ pullOk: false }).pulled)).toBe(1)
    expect(countReceived(pullResult().pulled)).toBe(2)
  })
})

describe('flashReceivedFiles', () => {
  it('keeps each file received with its content, replacing any kept before', () => {
    const request = { yar: { flash: vi.fn() } }

    flashReceivedFiles({
      request,
      pulled: pullResult({ content: true }).pulled
    })

    expect(request.yar.flash).toHaveBeenCalledWith(
      'ssclPulledFiles',
      [
        {
          filename: replyFilename,
          content: replyContent,
          contentTruncated: false
        }
      ],
      true
    )
  })

  it.each([
    ['no file came back with content', pullResult().pulled],
    ['the pull has no files', { ok: false }]
  ])('keeps nothing when %s', (_case, pulled) => {
    const request = { yar: { flash: vi.fn() } }

    flashReceivedFiles({ request, pulled })

    expect(request.yar.flash).not.toHaveBeenCalled()
  })
})

describe('redirectToPage', () => {
  it('redirects to the page with the query given, as a 303', () => {
    const code = vi.fn()
    const h = { redirect: vi.fn(() => ({ code })) }

    redirectToPage({ h, query: 'notification=x' })

    expect(h.redirect).toHaveBeenCalledWith(
      '/sscl-file-exchange?notification=x'
    )
    expect(code).toHaveBeenCalledWith(303)
  })
})
