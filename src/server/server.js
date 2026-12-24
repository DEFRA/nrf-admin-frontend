import path from 'path'
import hapi from '@hapi/hapi'
import Scooter from '@hapi/scooter'

import { router } from './plugins/router.js'
import { config } from '#/config/config.js'
import { pulse } from './plugins/pulse.js'
import { catchAll } from './common/helpers/errors.js'
import { getNunjucksConfig } from '#/config/nunjucks/nunjucks.js'
import { setupProxy } from './common/helpers/proxy/setup-proxy.js'
import { getRequestTracing } from './plugins/request-tracing.js'
import { getRequestLogger } from './plugins/request-logger.js'
import { getSessionCache } from './plugins/session-cache.js'
import { getCsrf } from './common/helpers/csrf.js'
import { getCacheEngine } from './common/helpers/session-cache/cache-engine.js'
import { secureContext } from '@defra/hapi-secure-context'
import { contentSecurityPolicy } from './plugins/content-security-policy.js'
import { applySecurityHeaders } from './plugins/security-headers.js'
import { metrics } from '@defra/cdp-metrics'
import { bearerAuth } from './common/helpers/auth/bearer-auth.js'
import { getAuthOidcPlugin } from './plugins/oidc-auth-plugin.js'
import { sessionCookie } from './plugins/session-cookie.js'
import { registerCachePlugin } from './plugins/register-cache.js'

export async function createServer() {
  setupProxy()
  const server = hapi.server({
    host: config.get('host'),
    port: config.get('port'),
    routes: {
      validate: {
        options: {
          abortEarly: false
        }
      },
      files: {
        relativeTo: path.resolve(config.get('root'), '.public')
      },
      security: {
        hsts: {
          maxAge: 31536000,
          includeSubDomains: true,
          preload: false
        },
        xss: 'enabled',
        noSniff: true,
        xframe: true
      }
    },
    router: {
      stripTrailingSlash: true
    },
    cache: [
      {
        name: config.get('session.cache.name'),
        engine: getCacheEngine(config.get('session.cache.engine'))
      }
    ],
    state: {
      strictHeader: false
    }
  })
  const disableAuth = config.get('disableAuth')

  await server.register([
    getRequestLogger(),
    getRequestTracing(),
    metrics,
    secureContext,
    pulse,
    getSessionCache(),
    getCsrf(),
    getNunjucksConfig(),
    Scooter,
    sessionCookie,
    { plugin: registerCachePlugin, options: config.get('session.cache') },
    ...(disableAuth ? [] : [getAuthOidcPlugin()]),
    contentSecurityPolicy,
    bearerAuth,
    router // Register all the controllers and routes from the router plugin
  ])

  server.ext('onPreResponse', catchAll)
  server.ext('onPreResponse', applySecurityHeaders)

  return server
}
