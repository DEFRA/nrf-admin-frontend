import { buildLogger } from '@defra/nrf-library'

import { getLoggerOptions } from '../../../plugins/logger-options.js'

let logger

/**
 * The service's shared logger. Config is read when it is first created,
 * which is normally when the first module that logs is imported.
 * @returns {import('pino').Logger} The logger
 */
function createLogger() {
  logger ??= buildLogger(getLoggerOptions())
  return logger
}

export { createLogger }
