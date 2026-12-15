import {
  addCertificateAccessPath,
  certificateAccessPath,
  removeCertificateAccessPath
} from './constants.js'
import { listCertificateAccessController } from './list-controller.js'
import {
  addCertificateAccessController,
  addCertificateAccessFormController
} from './add-controller.js'
import {
  removeCertificateAccessConfirmController,
  removeCertificateAccessController
} from './remove-controller.js'

/**
 * Sets up the routes used to list, add and remove the people who can open any
 * commitment certificate. These routes are registered in
 * src/server/plugins/router.js.
 */
export const certificateAccess = {
  plugin: {
    name: 'certificateAccess',
    register(server) {
      server.route([
        {
          method: 'GET',
          path: certificateAccessPath,
          ...listCertificateAccessController
        },
        {
          method: 'GET',
          path: addCertificateAccessPath,
          ...addCertificateAccessFormController
        },
        {
          method: 'POST',
          path: addCertificateAccessPath,
          ...addCertificateAccessController
        },
        {
          method: 'GET',
          path: removeCertificateAccessPath('{id}'),
          ...removeCertificateAccessConfirmController
        },
        {
          method: 'POST',
          path: removeCertificateAccessPath('{id}'),
          ...removeCertificateAccessController
        }
      ])
    }
  }
}
