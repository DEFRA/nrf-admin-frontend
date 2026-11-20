import { ssclFileExchangeController } from './controller.js'
import { ssclTestFileController } from './test-file-controller.js'
import { ssclFileExchangePath, ssclTestFilePath } from './constants.js'

/**
 * Sets up the routes used in the SSCL file exchange page.
 * These routes are registered in src/server/plugins/router.js.
 */
export const ssclFileExchange = {
  plugin: {
    name: 'ssclFileExchange',
    register(server) {
      server.route([
        {
          method: 'GET',
          path: ssclFileExchangePath,
          ...ssclFileExchangeController
        },
        {
          method: 'POST',
          path: ssclTestFilePath,
          ...ssclTestFileController
        }
      ])
    }
  }
}
