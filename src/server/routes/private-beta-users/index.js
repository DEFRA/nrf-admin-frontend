import {
  addPrivateBetaUserPath,
  privateBetaUsersPath,
  removePrivateBetaUserPath
} from './constants.js'
import {
  addPrivateBetaUserController,
  addPrivateBetaUserFormController
} from './add-controller.js'
import { listPrivateBetaUsersController } from './list-controller.js'
import {
  removePrivateBetaUserConfirmController,
  removePrivateBetaUserController
} from './remove-controller.js'

export const privateBetaUsers = {
  plugin: {
    name: 'privateBetaUsers',
    register(server) {
      server.route([
        {
          method: 'GET',
          path: privateBetaUsersPath,
          ...listPrivateBetaUsersController
        },
        {
          method: 'GET',
          path: addPrivateBetaUserPath,
          ...addPrivateBetaUserFormController
        },
        {
          method: 'POST',
          path: addPrivateBetaUserPath,
          ...addPrivateBetaUserController
        },
        {
          method: 'GET',
          path: removePrivateBetaUserPath('{id}'),
          ...removePrivateBetaUserConfirmController
        },
        {
          method: 'POST',
          path: removePrivateBetaUserPath('{id}'),
          ...removePrivateBetaUserController
        }
      ])
    }
  }
}
