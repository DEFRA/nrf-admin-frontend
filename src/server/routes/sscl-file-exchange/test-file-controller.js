import {
  maxTestFileBytes,
  ssclNotifications,
  ssclTestFileTypeSessionKey
} from './constants.js'
import { ssclTestExchangeSchema } from './schemas.js'
import {
  callSsclBackend,
  countReceived,
  flashReceivedFiles,
  redirectToPage
} from './sscl-backend.js'
import { failedSteps } from './steps.js'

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
  return new URLSearchParams({
    notification: ssclNotifications.sent,
    filename: exchange.pushed.filename,
    received: String(countReceived(exchange.pulled))
  })
}

/**
 * The uploaded file, or nothing when none was chosen: the browser then sends
 * an empty file part.
 * @param {unknown} testFile
 * @returns {Buffer | undefined}
 */
const uploaded = (testFile) =>
  Buffer.isBuffer(testFile) && testFile.length > 0 ? testFile : undefined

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
    const { result: exchange, notification } = await callSsclBackend({
      endpointPath: '/sftp/test-file',
      timeoutMs: exchangeTimeoutMs,
      payload: {
        fileType,
        ...(file && { content: file.toString('base64') })
      },
      schema: ssclTestExchangeSchema,
      errorNotification: ssclNotifications.error
    })
    if (!exchange) {
      return redirectToPage({ h, query: `notification=${notification}` })
    }
    flashReceivedFiles({ request, pulled: exchange.pulled })
    return redirectToPage({ h, query: outcomeQuery(exchange).toString() })
  }
}
