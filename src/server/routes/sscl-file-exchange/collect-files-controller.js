import { ssclNotifications } from './constants.js'
import { ssclTestPullSchema } from './schemas.js'
import {
  callSsclBackend,
  countReceived,
  flashReceivedFiles,
  redirectToPage
} from './sscl-backend.js'

// The backend starts no new pull after 60 seconds, but the download and the
// delete it is part way through can each take up to their own 30 second limit.
const pullTimeoutMs = 120000

/**
 * The SSCL file exchange page query reporting a backend POST /sftp/test-pull
 * result.
 * @param {import('./schemas.js').SsclTestPull} pull
 */
const outcomeQuery = (pull) =>
  pull.ok
    ? new URLSearchParams({
        notification: ssclNotifications.collected,
        received: String(countReceived(pull.pulled))
      })
    : new URLSearchParams({
        notification: ssclNotifications.problem,
        failed: 'pull'
      })

/**
 * Asks the backend to collect the files SSCL have left for NRF, without
 * sending a test file.
 */
export const ssclCollectFilesController = {
  async handler(request, h) {
    const { result: pull, notification } = await callSsclBackend({
      endpointPath: '/sftp/test-pull',
      timeoutMs: pullTimeoutMs,
      schema: ssclTestPullSchema,
      errorNotification: ssclNotifications.collectError
    })
    if (!pull) {
      return redirectToPage({ h, query: `notification=${notification}` })
    }
    flashReceivedFiles({ request, pulled: pull.pulled })
    return redirectToPage({ h, query: outcomeQuery(pull).toString() })
  }
}
