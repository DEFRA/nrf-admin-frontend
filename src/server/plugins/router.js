import inert from '@hapi/inert'

import { home } from '../routes/home/index.js'
import { quote } from '../routes/quote/index.js'
import { quoteDelete } from '../routes/quote/delete/index.js'
import { quotesBulkDelete } from '../routes/quotes/bulk-delete/index.js'
import { basePrices } from '../routes/base-prices/index.js'
import { certificateAccess } from '../routes/certificate-access/index.js'
import { privateBetaUsers } from '../routes/private-beta-users/index.js'
import { inflationIndex } from '../routes/inflation-index/index.js'
import { edpCapacity } from '../routes/edp-capacity/index.js'
import { tileCache } from '../routes/map-tile-cache/index.js'
import { ssclFileExchange } from '../routes/sscl-file-exchange/index.js'
import { about } from '../routes/about/index.js'
import { apiUploads } from '../routes/api/uploads/index.js'
import { apiDataSync } from '../routes/api/data-sync/index.js'
import { health } from '../routes/health/index.js'
import { auth } from '../routes/auth/index.js'
import { serveStaticFiles } from './serve-static-files.js'
import { config } from '#/config/config.js'

export const router = {
  plugin: {
    name: 'router',
    async register(server) {
      await server.register([inert])

      // Health-check route. Used by platform to check if service is running, do not remove!
      await server.register([health])

      // Application specific routes, add your own routes here
      await server.register([
        home,
        quote,
        quoteDelete,
        quotesBulkDelete,
        tileCache,
        ssclFileExchange,
        basePrices,
        certificateAccess,
        privateBetaUsers,
        inflationIndex,
        about,
        apiUploads,
        apiDataSync,
        auth
      ])

      // Changing an EDP's capacity is for testing only: the impact assessor
      // refuses it in production too
      if (config.get('cdpEnvironment') !== 'prod') {
        await server.register([edpCapacity])
      }

      // Static assets
      if (!config.get('isProduction') && !config.get('isTest')) {
        await (async () => {
          const createViteServer = (await import('vite')).createServer
          const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: 'custom'
          })

          await server.register({
            plugin: (await import('@defra/hapi-connect')).default,
            options: {
              path: '/public',
              middleware: [vite.middlewares]
            }
          })
        })()
      } else {
        server.register(serveStaticFiles)
      }
    }
  }
}
