import { http, HttpResponse } from 'msw'

import { statusCodes } from '#/server/common/constants/status-codes.js'

/**
 * Stubs an endpoint on the file's MSW server, recording every request's
 * headers and body. Shared by the impact assessor service tests.
 *
 * @param {object} params
 * @param {import('msw/node').SetupServer} params.mswServer
 * @param {'get' | 'post' | 'put' | 'patch' | 'delete'} params.method
 * @param {string} params.url
 * @param {() => import('msw').HttpResponse} params.respond
 * @returns {Promise<{ headers: Headers, body?: string }>[]} The requests made so far
 */
export function captureRequests({ mswServer, method, url, respond }) {
  const requests = []
  mswServer.use(
    http[method](url, async ({ request }) => {
      requests.push({
        headers: request.headers,
        body: (await request.text()) || undefined
      })
      return respond()
    })
  )
  return requests
}

/** A responder that fails the call with the given status and body. */
export const failWith = (status, body) => () =>
  HttpResponse.json(body, { status })

/** A responder that fails as any backend endpoint does on an unexpected error. */
export const failBackend = failWith(statusCodes.internalServerError, {
  statusCode: statusCodes.internalServerError,
  error: 'Internal Server Error',
  message: 'An internal server error occurred'
})

/**
 * A responder that fails as any impact assessor endpoint does on an unexpected
 * error, which it reports as plain text rather than JSON.
 */
export const failImpactAssessor = () =>
  HttpResponse.text('Internal Server Error', {
    status: statusCodes.internalServerError
  })

/**
 * Binds captureRequests to a file's MSW server, as the service tests call it.
 * @param {import('msw/node').SetupServer} mswServer
 * @returns {(method: 'get' | 'post' | 'put' | 'patch' | 'delete', url: string, respond: () => import('msw').HttpResponse) => { headers: Headers, body?: string }[]}
 */
export const captureOn = (mswServer) => (method, url, respond) =>
  captureRequests({ mswServer, method, url, respond })
