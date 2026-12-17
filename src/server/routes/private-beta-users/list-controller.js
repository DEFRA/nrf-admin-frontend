import Joi from 'joi'

import { jiraTicketUrl } from '#/server/common/helpers/jira-ticket.js'
import { getPrivateBetaUsers } from '#/server/common/services/private-beta-users.js'
import {
  addPrivateBetaUserPath,
  listErrorMessage,
  removePrivateBetaUserPath
} from './constants.js'
import { bannerFor, notifications } from './notifications.js'

export const listPrivateBetaUsersController = {
  options: {
    validate: {
      query: Joi.object({
        notification: Joi.string().valid(...Object.keys(notifications))
      })
    }
  },
  async handler(request, h) {
    const result = await getPrivateBetaUsers()

    return h.view('private-beta-users/index', {
      pageTitle: 'Private beta users',
      heading: 'Private beta users',
      addPath: addPrivateBetaUserPath,
      banner: bannerFor(request.query.notification),
      errorMessage: result.error ? listErrorMessage : undefined,
      users: (result.users ?? []).map((user) => ({
        ...user,
        jiraTicketUrl: jiraTicketUrl(user.jiraTicket),
        removePath: removePrivateBetaUserPath(user.id)
      }))
    })
  }
}
