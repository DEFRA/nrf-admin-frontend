import Wreck from '@hapi/wreck'
import { buildServiceHeaders, getRequestFromService } from '@defra/nrf-library'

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
