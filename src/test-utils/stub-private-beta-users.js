import { http, HttpResponse } from 'msw'

import { config } from '#/config/config.js'

export const privateBetaUsersEndpoint = `${config.get('backend.apiUrl')}/private-beta-users`

/**
 * Stubs the backend's private beta users list to return the given users.
 *
 * @param {{ mswServer: import('msw/node').SetupServer, users: import('#/server/common/services/private-beta-users.js').PrivateBetaUser[] }} params
 */
export const stubPrivateBetaUsers = ({ mswServer, users }) =>
  mswServer.use(
    http.get(privateBetaUsersEndpoint, () => HttpResponse.json(users))
  )
