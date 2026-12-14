import Joi from 'joi'

import { getInternalStaffAccess } from '#/server/common/services/internal-staff-access.js'
import {
  ACCESS_TYPE,
  addCertificateAccessPath,
  removeCertificateAccessPath
} from './constants.js'
import { notifications } from './notifications.js'

export const listCertificateAccessController = {
  options: {
    validate: {
      query: Joi.object({
        notification: Joi.string().valid(...Object.keys(notifications))
      })
    }
  },
  async handler(request, h) {
    const result = await getInternalStaffAccess(ACCESS_TYPE)

    return h.view('certificate-access/index', {
      pageTitle: 'Commitment certificate access',
      heading: 'Commitment certificate access',
      addPath: addCertificateAccessPath,
      banner: notifications[request.query.notification],
      errorMessage: result.error
        ? 'The list could not be loaded. Check the logs for details.'
        : undefined,
      people: (result.people ?? []).map((person) => ({
        ...person,
        removePath: removeCertificateAccessPath(person.id)
      }))
    })
  }
}
