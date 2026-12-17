import { statusCodes } from '#/server/common/constants/status-codes.js'
import { postRequestToBackend } from '#/server/common/services/nrf-backend.js'
import { createLogger } from '#/server/common/helpers/logging/logger.js'
import {
  ssclFileExchangePath,
  ssclNotifications,
  ssclPulledFilesFlashKey
} from './constants.js'

const logger = createLogger()

/**
 * Redirects back to the SSCL file exchange page with the query given.
 * @param {{ h: import('@hapi/hapi').ResponseToolkit, query: string }} params
 */
export const redirectToPage = ({ h, query }) =>
  h
    .redirect(`${ssclFileExchangePath}?${query}`)
    .code(statusCodes.redirectAfterPost)

/**
 * How many files a backend pull received.
 * @param {import('./schemas.js').SsclPulled} pulled
 */
export const countReceived = (pulled) =>
  pulled.files.filter((file) => file.status === 'received').length

/**
 * Keeps the files a backend pull received with their content in the flash,
 * for the page to show after the redirect.
 * @param {{ request: import('@hapi/hapi').Request, pulled: import('./schemas.js').SsclPulled }} params
 */
export const flashReceivedFiles = ({ request, pulled }) => {
  const received = (pulled.files ?? [])
    .filter(
      (file) => file.status === 'received' && typeof file.content === 'string'
    )
    .map(({ filename, content, contentTruncated }) => ({
      filename,
      content,
      contentTruncated: Boolean(contentTruncated)
    }))
  if (received.length) {
    // Replaces any files flashed by an exchange whose page was never shown.
    request.yar.flash(ssclPulledFilesFlashKey, received, true)
  }
}

/**
 * Calls one of the backend's SSCL test routes and checks its answer against
 * the schema. Reports a failure as the notification to show: switched off
 * when the route is not there, otherwise the error notification given.
 * @template T
 * @param {object} params
 * @param {string} params.endpointPath
 * @param {number} params.timeoutMs
 * @param {Record<string, unknown>} [params.payload]
 * @param {import('joi').Schema<T>} params.schema
 * @param {string} params.errorNotification
 * @returns {Promise<{ result: T, notification?: never } | { result?: never, notification: string }>}
 */
export const callSsclBackend = async ({
  endpointPath,
  timeoutMs,
  payload,
  schema,
  errorNotification
}) => {
  let response
  try {
    response = await postRequestToBackend({ endpointPath, timeoutMs, payload })
  } catch (requestError) {
    return {
      notification:
        requestError.output?.statusCode === statusCodes.notFound
          ? ssclNotifications.disabled
          : errorNotification
    }
  }

  const { value, error } = schema.validate(response.payload)
  if (error) {
    logger.error(error, `Unexpected response from backend ${endpointPath}`)
    return { notification: errorNotification }
  }
  return { result: value }
}
