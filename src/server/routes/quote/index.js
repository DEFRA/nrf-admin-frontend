import { quoteController } from './controller.js'

/**
 * Sets up the routes used in the quote page.
 * These routes are registered by the router plugin.
 */
export const quote = {
  plugin: {
    name: 'quote',
    register(server) {
      server.route([
        {
          method: 'GET',
          path: '/quote/{reference}',
          ...quoteController
        }
      ])
    }
  }
}
