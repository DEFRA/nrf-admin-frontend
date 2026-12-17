import Wreck from '@hapi/wreck'
import {
  buildServiceHeaders,
  getRequestFromService,
  wreckErrorContext
} from '@defra/nrf-library'

import { config } from '../../../config/config.js'
import { createLogger } from '../helpers/logging/logger.js'

const logger = createLogger()

const backendUrl = (endpointPath) =>
  `${config.get('backend.apiUrl')}${endpointPath}`

const backendHeaders = () =>
  buildServiceHeaders({
    traceHeaderName: config.get('tracing.header'),
    serviceKey: config.get('backend.apiKey')
  })

export const getRequestFromBackend = ({ endpointPath }) =>
  getRequestFromService({
    url: backendUrl(endpointPath),
    headers: backendHeaders(),
    logger,
    errorMessage: 'Backend request failed'
  })

/**
 * @typedef {{ endpointPath: string }} BackendRequest - endpointPath is the
 *   backend endpoint, e.g. /quotes/NRL-000001
 * @typedef {{ res: import('node:http').IncomingMessage, payload: unknown }} BackendResponse
 *   A Wreck response with its payload parsed from JSON
 */

/**
 * @param {BackendRequest} params
 * @returns {Promise<BackendResponse>}
 */
export const deleteRequestFromBackend = async ({ endpointPath }) => {
  try {
    const url = backendUrl(endpointPath)
    const response = await Wreck.delete(url, {
      json: true,
      headers: backendHeaders()
    })
    return response
  } catch (error) {
    logger.error(error, 'Backend delete request failed')
    throw error
  }
}

/**
 * @typedef {object} BackendPostOptions
 * @property {number} timeoutMs - how long to wait for the backend before
 *   giving up
 * @property {Record<string, unknown>} [payload] - sent as JSON
 */

/**
 * Posts to the backend, with a JSON body if a payload is given.
 * @param {BackendRequest & BackendPostOptions} params
 * @returns {Promise<BackendResponse>}
 */
export const postRequestToBackend = async ({
  endpointPath,
  timeoutMs,
  payload
}) => {
  try {
    const url = backendUrl(endpointPath)
    return await Wreck.post(url, {
      json: true,
      headers: backendHeaders(),
      timeout: timeoutMs,
      ...(payload && { payload })
    })
  } catch (error) {
    logger.error(error, 'Backend post request failed')
    throw error
  }
}

const CALL_TIMEOUT_MS = 10_000

/**
 * @typedef {object} BackendFailure
 * @property {string} error Describes the call that failed
 * @property {number} [statusCode] The backend's status, when it answered
 */

/**
 * Calls a backend endpoint. Unlike the helpers above, a failure is returned
 * rather than thrown, so the caller can show the user a message.
 *
 * @param {object} params
 * @param {'get' | 'post' | 'delete'} params.method
 * @param {string} params.endpointPath
 * @param {Record<string, unknown>} [params.body] sent as JSON
 * @param {string} params.action Describes the call in log messages
 * @returns {Promise<{ payload: unknown, error?: undefined } | BackendFailure>}
 */
export async function callBackend({ method, endpointPath, body, action }) {
  logger.info({ method }, `${action} - calling backend`)

  try {
    const { payload } = await Wreck[method](backendUrl(endpointPath), {
      json: true,
      headers: backendHeaders(),
      timeout: CALL_TIMEOUT_MS,
      ...(body && { payload: body })
    })
    return { payload }
  } catch (error) {
    const { statusCode } = wreckErrorContext(error)
    logger.error(error, `${action} failed - statusCode: ${statusCode}`)
    return { error: action, statusCode }
  }
}
