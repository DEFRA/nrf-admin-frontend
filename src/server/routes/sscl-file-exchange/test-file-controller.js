import joi from 'joi'

import { statusCodes } from '#/server/common/constants/status-codes.js'
import { postRequestToBackend } from '#/server/common/services/nrf-backend.js'
import { createLogger } from '#/server/common/helpers/logging/logger.js'
import { ssclFileExchangePath, ssclNotifications } from './constants.js'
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
 * Asks the backend to push a PGP test file to SSCL and pull SSCL's files, to
 * prove connectivity with SSCL's MOVEit server.
 */
export const ssclTestFileController = {
  options: {
    validate: {
      payload: joi.object({})
    }
  },
  async handler(_request, h) {
    let response
    try {
      response = await postRequestToBackend({
        endpointPath: '/sftp/test-file',
        timeoutMs: exchangeTimeoutMs
      })
    } catch (requestError) {
      const notification =
        requestError.output?.statusCode === statusCodes.notFound
          ? ssclNotifications.disabled
          : ssclNotifications.error
      return redirectToPage({ h, query: `notification=${notification}` })
    }

    const { value: exchange, error } = ssclTestExchangeSchema.validate(
      response.payload
    )
    if (error) {
      logger.error(error, 'Unexpected SSCL test exchange response')
      return redirectToPage({
        h,
        query: `notification=${ssclNotifications.error}`
      })
    }
    return redirectToPage({ h, query: outcomeQuery(exchange).toString() })
  }
}
