import { statusCodes } from '#/server/common/constants/status-codes.js'
import { auditPrivateBetaUserAdded } from '#/server/common/helpers/auditing/index.js'
import { notificationFor } from '#/server/common/helpers/notification-for.js'
import { addPrivateBetaUser } from '#/server/common/services/private-beta-users.js'
import { privateBetaUsersPath } from './constants.js'
import {
  emptyAddFormValues,
  formViewOf,
  redirectToFormWithErrors
} from './form-state.js'
import { validateAddForm } from './form-validation.js'
import { duplicateStatus, redirectToList } from './notifications.js'
import { addFormPayloadSchema } from './schemas.js'

/**
 * Adds the user and records who added them.
 *
 * @param {{ request: import('@hapi/hapi').Request, user: { email: string } & import('./form-validation.js').RequestDetails }} params
 */
const savePrivateBetaUser = async ({ request, user }) => {
  const { credentials } = request.auth
  const result = await addPrivateBetaUser({
    ...user,
    createdByEmail: credentials.email,
    createdByName: credentials.displayName
  })
  if (!result.error) {
    auditPrivateBetaUserAdded({ credentials, ...user })
  }
  return result
}

export const addPrivateBetaUserFormController = {
  handler(request, h) {
    return h.view('private-beta-users/form', {
      pageTitle: 'Add a private beta user',
      heading: 'Add a private beta user',
      backHref: privateBetaUsersPath,
      ...formViewOf({ request, defaultValues: emptyAddFormValues() })
    })
  }
}

export const addPrivateBetaUserController = {
  options: {
    validate: {
      payload: addFormPayloadSchema
    }
  },
  async handler(request, h) {
    const { errors, value } = validateAddForm({ payload: request.payload })
    if (!value) {
      return redirectToFormWithErrors({ request, h, errors })
    }

    const result = await savePrivateBetaUser({ request, user: value })
    return redirectToList({
      h,
      notification: notificationFor({
        result,
        success: 'private-beta-user-added',
        failure: 'private-beta-user-error',
        byStatus: duplicateStatus
      })
    }).code(statusCodes.redirectAfterPost)
  }
}
