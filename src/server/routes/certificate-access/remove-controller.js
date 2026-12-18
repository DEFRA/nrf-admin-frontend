import Boom from '@hapi/boom'
import Joi from 'joi'

import { statusCodes } from '#/server/common/constants/status-codes.js'
import { auditCertificateAccessRemoved } from '#/server/common/helpers/auditing/index.js'
import {
  getInternalStaffAccess,
  removeInternalStaffAccess
} from '#/server/common/services/internal-staff-access.js'
import { ACCESS_TYPE, certificateAccessPath } from './constants.js'
import {
  notFoundStatus,
  notificationFor,
  redirectToList
} from './notifications.js'
import { idParamSchema } from '#/server/common/validation/id-param-schema.js'

export const removeCertificateAccessConfirmController = {
  options: {
    validate: {
      params: idParamSchema
    }
  },
  async handler(request, h) {
    const result = await getInternalStaffAccess(ACCESS_TYPE)
    if (result.error) {
      throw Boom.badGateway('Could not load the list', {
        message: 'The list could not be loaded. Check the logs for details.'
      })
    }

    const person = result.people.find(({ id }) => id === request.params.id)
    if (!person) {
      return redirectToList({ h, notification: 'access-not-found' })
    }

    return h.view('certificate-access/remove', {
      pageTitle: 'Remove this email address?',
      heading: 'Remove this email address?',
      backHref: certificateAccessPath,
      formAction: request.path,
      person
    })
  }
}

export const removeCertificateAccessController = {
  options: {
    validate: {
      params: idParamSchema,
      payload: Joi.object({})
    }
  },
  async handler(request, h) {
    const result = await removeInternalStaffAccess(request.params.id)
    if (!result.error) {
      auditCertificateAccessRemoved({
        credentials: request.auth.credentials,
        staffEmail: result.access.email
      })
    }

    return redirectToList({
      h,
      notification: notificationFor({
        result,
        success: 'access-removed',
        byStatus: notFoundStatus
      })
    }).code(statusCodes.redirectAfterPost)
  }
}
