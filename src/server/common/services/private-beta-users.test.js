import { HttpResponse } from 'msw'

import {
  newerPrivateBetaUser,
  olderPrivateBetaUser
} from '#/test-utils/fixtures/private-beta-users.js'
import { captureRequests, failWith } from '#/test-utils/msw-capture.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { privateBetaUsersEndpoint } from '#/test-utils/stub-private-beta-users.js'
import {
  addPrivateBetaUser,
  getPrivateBetaUsers,
  removePrivateBetaUser
} from './private-beta-users.js'

const endpoint = privateBetaUsersEndpoint
const mswServer = setupMswServer()

describe('private beta users service', () => {
  describe('getPrivateBetaUsers', () => {
    it('returns the users', async () => {
      captureRequests({
        mswServer,
        method: 'get',
        url: endpoint,
        respond: () =>
          HttpResponse.json([newerPrivateBetaUser, olderPrivateBetaUser])
      })

      expect(await getPrivateBetaUsers()).toEqual({
        users: [newerPrivateBetaUser, olderPrivateBetaUser]
      })
    })

    it('reports the status code when the call fails', async () => {
      captureRequests({
        mswServer,
        method: 'get',
        url: endpoint,
        respond: failWith(500, {})
      })

      expect(await getPrivateBetaUsers()).toEqual({
        error: 'Unable to fetch private beta users',
        statusCode: 500
      })
    })
  })

  describe('addPrivateBetaUser', () => {
    const user = {
      email: newerPrivateBetaUser.email,
      requestor: newerPrivateBetaUser.requestor,
      jiraTicket: newerPrivateBetaUser.jiraTicket,
      createdByEmail: newerPrivateBetaUser.createdByEmail,
      createdByName: newerPrivateBetaUser.createdByName
    }

    it('posts the details as JSON and returns the new user', async () => {
      const requests = captureRequests({
        mswServer,
        method: 'post',
        url: endpoint,
        respond: () => HttpResponse.json(newerPrivateBetaUser, { status: 201 })
      })

      const result = await addPrivateBetaUser(user)

      expect(result).toEqual({ user: newerPrivateBetaUser })
      expect(requests[0].headers.get('content-type')).toContain(
        'application/json'
      )
      expect(JSON.parse(requests[0].body)).toEqual(user)
    })

    it('reports a duplicate by its status code', async () => {
      captureRequests({
        mswServer,
        method: 'post',
        url: endpoint,
        respond: failWith(409, {})
      })

      expect(await addPrivateBetaUser(user)).toEqual({
        error: 'Unable to add private beta user',
        statusCode: 409
      })
    })
  })

  describe('removePrivateBetaUser', () => {
    const url = `${endpoint}/${newerPrivateBetaUser.id}`

    it('deletes by id and returns the removed user', async () => {
      captureRequests({
        mswServer,
        method: 'delete',
        url,
        respond: () => HttpResponse.json(newerPrivateBetaUser)
      })

      expect(await removePrivateBetaUser(newerPrivateBetaUser.id)).toEqual({
        user: newerPrivateBetaUser
      })
    })

    it('reports the status code when the call fails', async () => {
      captureRequests({
        mswServer,
        method: 'delete',
        url,
        respond: failWith(404, {})
      })

      expect(await removePrivateBetaUser(newerPrivateBetaUser.id)).toEqual({
        error: 'Unable to remove private beta user',
        statusCode: 404
      })
    })
  })
})
