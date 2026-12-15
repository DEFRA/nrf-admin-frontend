import { http, HttpResponse } from 'msw'

import { config } from '#/config/config.js'
import {
  ssclCollectFilesPath,
  ssclTestFilePath
} from '#/server/routes/sscl-file-exchange/constants.js'
import { authenticatedRequest, loadPageWithCookie } from './load-page.js'
import { submitForm } from './submit-form.js'

/** The backend endpoint the SSCL file exchange page sends test files to. */
export const backendSsclTestFileEndpoint = `${config.get('backend.apiUrl')}/sftp/test-file`

/** The backend endpoint the SSCL file exchange page collects SSCL's files from. */
export const backendSsclTestPullEndpoint = `${config.get('backend.apiUrl')}/sftp/test-pull`

/**
 * @typedef {object} SubmitAndLoadParams
 * @property {import('msw/node').SetupServer} mswServer
 * @property {import('@hapi/hapi').Server} server
 * @property {Record<string, unknown>} result - the backend's response body
 */

/**
 * Stubs the backend endpoint with the result given, sends one of the page's
 * forms with no fields, and loads the page it redirects to.
 * @param {SubmitAndLoadParams & { backendEndpoint: string, formPath: string }} params
 * @returns {Promise<{ document: Document, cookie: string, location: string }>}
 */
const submitAndLoadPage = async ({
  mswServer,
  server,
  result,
  backendEndpoint,
  formPath
}) => {
  mswServer.use(http.post(backendEndpoint, () => HttpResponse.json(result)))
  const { response, cookie } = await submitForm({
    server,
    url: formPath,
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
 * Stubs the backend's SSCL test exchange with the result given, sends the
 * SSCL test file form with no file, and loads the page it redirects to.
 * @param {SubmitAndLoadParams} params
 */
export const sendSsclTestFileAndLoadPage = (params) =>
  submitAndLoadPage({
    ...params,
    backendEndpoint: backendSsclTestFileEndpoint,
    formPath: ssclTestFilePath
  })

/**
 * Stubs the backend's SSCL pull with the result given, sends the collect
 * files form, and loads the page it redirects to.
 * @param {SubmitAndLoadParams} params
 */
export const collectSsclFilesAndLoadPage = (params) =>
  submitAndLoadPage({
    ...params,
    backendEndpoint: backendSsclTestPullEndpoint,
    formPath: ssclCollectFilesPath
  })
