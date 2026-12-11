import { statusCodes } from '#/server/common/constants/status-codes.js'
import { postRequestToBackend } from '#/server/common/services/nrf-backend.js'
import { createLogger } from '#/server/common/helpers/logging/logger.js'
import {
  maxTestFileBytes,
  ssclFileExchangePath,
  ssclNotifications,
  ssclPulledFilesFlashKey,
  ssclTestFileTypeSessionKey
} from './constants.js'
import { ssclTestExchangeSchema } from './schemas.js'
import { failedSteps } from './steps.js'

const logger = createLogger()

// The backend starts no new pull after 60 seconds, but each SFTP operation it
// is part way through (download, delete) can take up to its own 30 second
// limit, after a push and a listing that can each take 30 seconds too.
const exchangeTimeoutMs = 300000

/**
 * The SSCL file exchange page query reporting a backend POST /sftp/test-file
 * result.
 * @param {import('./schemas.js').SsclTestExchange} exchange
 */
const outcomeQuery = (exchange) => {
  if (!exchange.ok) {
    const query = new URLSearchParams({
      notification: ssclNotifications.problem
    })
    const failed = failedSteps(exchange)
    if (failed.length) {
      query.set('failed', failed.join(','))
    }
    return query
  }
  const received = exchange.pulled.files.filter(
    (file) => file.status === 'received'
  ).length
  return new URLSearchParams({
    notification: ssclNotifications.sent,
    filename: exchange.pushed.filename,
    received: String(received)
  })
}

/**
 * @param {{ h: import('@hapi/hapi').ResponseToolkit, query: string }} params
 */
const redirectToPage = ({ h, query }) =>
  h
    .redirect(`${ssclFileExchangePath}?${query}`)
    .code(statusCodes.redirectAfterPost)

/**
 * The files received in an exchange that came back with their content, for
 * the page to show after the redirect.
 * @param {import('./schemas.js').SsclTestExchange} exchange
 */
const receivedWithContent = (exchange) =>
  (exchange.pulled.files ?? [])
    .filter(
      (file) => file.status === 'received' && typeof file.content === 'string'
    )
    .map(({ filename, content, contentTruncated }) => ({
      filename,
      content,
      contentTruncated: Boolean(contentTruncated)
    }))

/**
 * The uploaded file, or nothing when none was chosen: the browser then sends
 * an empty file part.
 * @param {unknown} testFile
 * @returns {Buffer | undefined}
 */
const uploaded = (testFile) =>
  Buffer.isBuffer(testFile) && testFile.length > 0 ? testFile : undefined

/**
 * Sends the test file to the backend's SSCL test exchange and checks its
 * answer. Reports a failure as the notification to show.
 * @param {{ fileType: string, file?: Buffer }} params
 * @returns {Promise<{ exchange: import('./schemas.js').SsclTestExchange } | { notification: string }>}
 */
const exchangeWithSscl = async ({ fileType, file }) => {
  let response
  try {
    response = await postRequestToBackend({
      endpointPath: '/sftp/test-file',
      timeoutMs: exchangeTimeoutMs,
      payload: {
        fileType,
        ...(file && { content: file.toString('base64') })
      }
    })
  } catch (requestError) {
    return {
      notification:
        requestError.output?.statusCode === statusCodes.notFound
          ? ssclNotifications.disabled
          : ssclNotifications.error
    }
  }

  const { value: exchange, error } = ssclTestExchangeSchema.validate(
    response.payload
  )
  if (error) {
    logger.error(error, 'Unexpected SSCL test exchange response')
    return { notification: ssclNotifications.error }
  }
  return { exchange }
}

/**
 * Asks the backend to push a PGP test file to SSCL, of the type chosen and
 * holding the file uploaded (or a dummy file when none is), and to pull
 * SSCL's files, to prove connectivity with SSCL's MOVEit server.
 */
export const ssclTestFileController = {
  async handler(request, h) {
    const { fileType, testFile } = request.payload ?? {}
    request.yar.set(ssclTestFileTypeSessionKey, fileType)
    const file = uploaded(testFile)
    if (file && file.length > maxTestFileBytes) {
      return redirectToPage({
        h,
        query: `notification=${ssclNotifications.tooLarge}`
      })
    }
    const { exchange, notification } = await exchangeWithSscl({
      fileType,
      file
    })
    if (!exchange) {
      return redirectToPage({ h, query: `notification=${notification}` })
    }
    const received = receivedWithContent(exchange)
    if (received.length) {
      // Replaces any files flashed by an exchange whose page was never shown.
      request.yar.flash(ssclPulledFilesFlashKey, received, true)
    }
    return redirectToPage({ h, query: outcomeQuery(exchange).toString() })
  }
}
