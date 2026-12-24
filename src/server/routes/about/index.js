import { aboutController } from './controller.js'

/**
 * Sets up the routes used in the /about page.
 * These routes are registered by the router plugin.
 */
export const about = {
  plugin: {
    name: 'about',
    register(server) {
      server.route([
        {
          method: 'GET',
          path: '/about',
          ...aboutController
        }
      ])
    }
  }
}
