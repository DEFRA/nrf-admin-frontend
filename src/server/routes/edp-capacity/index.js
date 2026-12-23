import { changeEdpCapacityPath, edpCapacityPath } from './constants.js'
import { listEdpCapacityController } from './list-controller.js'
import {
  changeEdpCapacityController,
  changeEdpCapacityFormController
} from './change-controller.js'

/**
 * Sets up the routes used to see and change the housing units each EDP can
 * commit to, and see how many remain. Registered outside production only,
 * where the journey tests raise the capacity so leftover commitment
 * certificates can't use it up.
 */
export const edpCapacity = {
  plugin: {
    name: 'edpCapacity',
    register(server) {
      server.route([
        {
          method: 'GET',
          path: edpCapacityPath,
          ...listEdpCapacityController
        },
        {
          method: 'GET',
          path: changeEdpCapacityPath('{id}'),
          ...changeEdpCapacityFormController
        },
        {
          method: 'POST',
          path: changeEdpCapacityPath('{id}'),
          ...changeEdpCapacityController
        }
      ])
    }
  }
}
