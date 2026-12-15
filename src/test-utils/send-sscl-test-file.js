import { http, HttpResponse } from 'msw'

import { config } from '#/config/config.js'
import { authenticatedRequest, loadPageWithCookie } from './load-page.js'
import { submitForm } from './submit-form.js'

/** The backend endpoint the SSCL file exchange page sends test files to. */
export const backendSsclTestFileEndpoint = `${config.get('backend.apiUrl')}/sftp/test-file`

/** The backend endpoint the SSCL file exchange page collects SSCL's files from. */
export const backendSsclTestPullEndpoint = `${config.get('backend.apiUrl')}/sftp/test-pull`

/**
 * Stubs the backend's SSCL test exchange with the result given, sends the
 * SSCL test file form with no file, and loads the page it redirects to.
 * @param {object} params
 * @param {import('msw/node').SetupServer} params.mswServer
 * @param {import('@hapi/hapi').Server} params.server
 * @param {Record<string, unknown>} params.result - the backend's response body
 * @returns {Promise<{ document: Document, cookie: string, location: string }>}
 */
export const sendSsclTestFileAndLoadPage = async ({
  mswServer,
  server,
  result
}) => {
  mswServer.use(
    http.post(backendSsclTestFileEndpoint, () => HttpResponse.json(result))
  )
  const { response, cookie } = await submitForm({
    server,
    url: '/sscl-file-exchange/test-file',
    payload: {},
    auth: authenticatedRequest
  })
  const location = response.headers.location
  const page = await loadPageWithCookie({
    requestUrl: location,
    server,
    cookie,
    auth: authenticatedRequest
  })
  return { ...page, location }
}

/**
 * Stubs the backend's SSCL pull with the result given, sends the collect
 * files form, and loads the page it redirects to.
 * @param {object} params
 * @param {import('msw/node').SetupServer} params.mswServer
 * @param {import('@hapi/hapi').Server} params.server
 * @param {Record<string, unknown>} params.result - the backend's response body
 * @returns {Promise<{ document: Document, cookie: string, location: string }>}
 */
export const collectSsclFilesAndLoadPage = async ({
  mswServer,
  server,
  result
}) => {
  mswServer.use(
    http.post(backendSsclTestPullEndpoint, () => HttpResponse.json(result))
  )
  const { response, cookie } = await submitForm({
    server,
    url: '/sscl-file-exchange/collect-files',
    payload: {},
    auth: authenticatedRequest
  })
  const location = response.headers.location
  const page = await loadPageWithCookie({
    requestUrl: location,
    server,
    cookie,
    auth: authenticatedRequest
  })
  return { ...page, location }
}
