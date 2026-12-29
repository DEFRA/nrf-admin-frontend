import yar from '@hapi/yar'

import { config } from '#/config/config.js'

/**
 * The yar session plugin, configured when called.
 * Set options.maxCookieSize to 0 to always use server-side storage
 * @returns {import('@hapi/hapi').ServerRegisterPluginObject<import('@hapi/yar').YarOptions>} The plugin to register
 */
export const getSessionCache = () => {
  const sessionConfig = config.get('session')
  return {
    plugin: yar,
    options: {
      name: sessionConfig.cookie.name,
      cache: {
        cache: sessionConfig.cache.name,
        expiresIn: sessionConfig.cache.ttl
      },
      storeBlank: false,
      errorOnCacheNotReady: true,
      cookieOptions: {
        password: sessionConfig.cookie.password,
        ttl: sessionConfig.cookie.ttl,
        isSecure: sessionConfig.cookie.secure,
        clearInvalid: true
      }
    }
  }
}
