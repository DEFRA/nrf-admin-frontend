import Boom from '@hapi/boom'

import { statusCodes } from '#/server/common/constants/status-codes.js'
import { auditPrivateBetaUserRemoved } from '#/server/common/helpers/auditing/index.js'
import { jiraTicketUrl } from '#/server/common/helpers/jira-ticket.js'
import { notificationFor } from '#/server/common/helpers/notification-for.js'
import {
  getPrivateBetaUsers,
  removePrivateBetaUser
} from '#/server/common/services/private-beta-users.js'
import { idParamSchema } from '#/server/common/validation/id-param-schema.js'
import { privateBetaUsersPath } from './constants.js'
import {
  emptyRemoveFormValues,
  formViewOf,
  redirectToFormWithErrors
} from './form-state.js'
import { validateRemoveForm } from './form-validation.js'
import { notFoundStatus, redirectToList } from './notifications.js'
import { removeFormPayloadSchema } from './schemas.js'

/**
 * Finds one user on the list, as the backend has no endpoint for a single user.
 *
 * @param {number} id
 * @returns {Promise<import('#/server/common/services/nrf-backend.js').BackendFailure | { user: import('#/server/common/services/private-beta-users.js').PrivateBetaUser | undefined }>}
 */
const loadUser = async (id) => {
  const result = await getPrivateBetaUsers()
  return result.error
    ? result
    : { user: result.users.find(({ id: userId }) => userId === id) }
}

/**
 * Removes the user and records who removed them, and at whose request.
 *
 * @param {{ request: import('@hapi/hapi').Request, requestDetails: import('./form-validation.js').RequestDetails }} params
 */
const removePrivateBetaUserAndAudit = async ({ request, requestDetails }) => {
  const result = await removePrivateBetaUser(request.params.id)
  if (!result.error) {
    auditPrivateBetaUserRemoved({
      credentials: request.auth.credentials,
      email: result.user.email,
      ...requestDetails
    })
  }
  return result
}

export const removePrivateBetaUserConfirmController = {
  options: {
    validate: {
      params: idParamSchema
    }
  },
  async handler(request, h) {
    const loaded = await loadUser(request.params.id)
    if (loaded.error) {
      throw Boom.badGateway('Could not load the private beta users list')
    }
    if (!loaded.user) {
      return redirectToList({ h, notification: 'private-beta-user-not-found' })
    }

    return h.view('private-beta-users/remove', {
      pageTitle: 'Remove this private beta user?',
      heading: 'Remove this private beta user?',
      backHref: privateBetaUsersPath,
      user: loaded.user,
      jiraTicketUrl: jiraTicketUrl(loaded.user.jiraTicket),
      ...formViewOf({
        request,
        defaultValues: emptyRemoveFormValues()
      })
    })
  }
}

export const removePrivateBetaUserController = {
  options: {
    validate: {
      params: idParamSchema,
      payload: removeFormPayloadSchema
    }
  },
  async handler(request, h) {
    const { errors, value } = validateRemoveForm({ payload: request.payload })
    if (!value) {
      return redirectToFormWithErrors({ request, h, errors })
    }

    const result = await removePrivateBetaUserAndAudit({
      request,
      requestDetails: value
    })
    return redirectToList({
      h,
      notification: notificationFor({
        result,
        success: 'private-beta-user-removed',
        failure: 'private-beta-user-error',
        byStatus: notFoundStatus
      })
    }).code(statusCodes.redirectAfterPost)
  }
}
