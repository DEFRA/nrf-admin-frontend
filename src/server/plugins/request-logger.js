import { createRequestLogger } from '@defra/nrf-library'

import { getLoggerOptions } from './logger-options.js'

const pathToIgnore = (_, request) =>
  request.path.startsWith('/public') ||
  request.path === '/health' ||
  request.path === '/favicon.ico'

/**
 * The hapi-pino request logger plugin, configured from config when called.
 * @returns {import('@hapi/hapi').ServerRegisterPluginObject<unknown>} The plugin to register
 */
export const getRequestLogger = () =>
  createRequestLogger(getLoggerOptions(), {
    ignoreFunc: pathToIgnore
  })
