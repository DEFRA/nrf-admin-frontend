import { statusCodes } from '#/server/common/constants/status-codes.js'
import { auditCertificateAccessAdded } from '#/server/common/helpers/auditing/index.js'
import { addInternalStaffAccess } from '#/server/common/services/internal-staff-access.js'
import {
  ACCESS_TYPE,
  addCertificateAccessPath,
  certificateAccessPath
} from './constants.js'
import { saveFormState, takeFormState } from './form-state.js'
import { allowedEmailsText, validateStaffEmail } from './form-validation.js'
import {
  duplicateStatus,
  notificationFor,
  redirectToList
} from './notifications.js'
import { addFormPayloadSchema } from './schemas.js'

export const addCertificateAccessFormController = {
  handler(request, h) {
    const { values, errors } = takeFormState(request)
    const errorList = Object.values(errors).map((text) => ({
      text,
      href: '#email'
    }))

    return h.view('certificate-access/form', {
      pageTitle: 'Add an email address',
      heading: 'Add an email address',
      backHref: certificateAccessPath,
      formAction: request.path,
      values,
      errors,
      errorList,
      allowedEmails: allowedEmailsText()
    })
  }
}

export const addCertificateAccessController = {
  options: {
    validate: {
      payload: addFormPayloadSchema
    }
  },
  async handler(request, h) {
    const { error, value } = validateStaffEmail(request.payload.email)
    if (error) {
      saveFormState({
        request,
        state: {
          values: { email: request.payload.email },
          errors: { email: error }
        }
      })
      return h
        .redirect(`${addCertificateAccessPath}#`)
        .code(statusCodes.redirectAfterPost)
    }

    const { credentials } = request.auth
    const result = await addInternalStaffAccess({
      accessType: ACCESS_TYPE,
      email: value,
      createdByEmail: credentials.email,
      createdByName: credentials.displayName
    })
    if (!result.error) {
      auditCertificateAccessAdded({
        credentials,
        staffEmail: result.access.email
      })
    }

    return redirectToList({
      h,
      notification: notificationFor({
        result,
        success: 'access-added',
        byStatus: duplicateStatus
      })
    }).code(statusCodes.redirectAfterPost)
  }
}
