import { INTERNAL_STAFF_ACCESS_TYPES } from '@defra/nrf-library'
import { HttpResponse } from 'msw'

import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { captureRequests, failWith } from '#/test-utils/msw-capture.js'
import {
  newerAccess,
  olderAccess
} from '#/test-utils/fixtures/certificate-access.js'
import { config } from '#/config/config.js'
import {
  addInternalStaffAccess,
  getInternalStaffAccess,
  removeInternalStaffAccess
} from './internal-staff-access.js'

const endpoint = `${config.get('backend.apiUrl')}/internal-staff-access`
const mswServer = setupMswServer()

const capture = (method, url, respond) =>
  captureRequests({ mswServer, method, url, respond })

describe('internal staff access service', () => {
  describe('getInternalStaffAccess', () => {
    it('returns the people for the access type', async () => {
      const requests = capture('get', endpoint, () =>
        HttpResponse.json([newerAccess, olderAccess])
      )

      const result = await getInternalStaffAccess(
        INTERNAL_STAFF_ACCESS_TYPES.commitmentCertificate
      )

      expect(result).toEqual({ people: [newerAccess, olderAccess] })
      expect(requests).toHaveLength(1)
    })

    it('reports the status code when the call fails', async () => {
      capture('get', endpoint, failWith(500, {}))

      expect(
        await getInternalStaffAccess(
          INTERNAL_STAFF_ACCESS_TYPES.commitmentCertificate
        )
      ).toEqual({
        error: 'Unable to fetch internal staff access',
        statusCode: 500
      })
    })
  })

  describe('addInternalStaffAccess', () => {
    const params = {
      accessType: newerAccess.accessType,
      email: newerAccess.email,
      createdByEmail: newerAccess.createdByEmail,
      createdByName: newerAccess.createdByName
    }

    it('posts the details as JSON and returns the new row', async () => {
      const requests = capture('post', endpoint, () =>
        HttpResponse.json(newerAccess, { status: 201 })
      )

      const result = await addInternalStaffAccess(params)

      expect(result).toEqual({ access: newerAccess })
      expect(requests[0].headers.get('content-type')).toContain(
        'application/json'
      )
      expect(JSON.parse(requests[0].body)).toEqual(params)
    })

    it('reports a duplicate by its status code', async () => {
      capture('post', endpoint, failWith(409, {}))

      expect(await addInternalStaffAccess(params)).toEqual({
        error: 'Unable to add internal staff access',
        statusCode: 409
      })
    })
  })

  describe('removeInternalStaffAccess', () => {
    const url = `${endpoint}/${newerAccess.id}`

    it('deletes by id and returns the removed row', async () => {
      capture('delete', url, () => HttpResponse.json(newerAccess))

      expect(await removeInternalStaffAccess(newerAccess.id)).toEqual({
        access: newerAccess
      })
    })

    it('reports the status code when the call fails', async () => {
      capture('delete', url, failWith(404, {}))

      expect(await removeInternalStaffAccess(newerAccess.id)).toEqual({
        error: 'Unable to remove internal staff access',
        statusCode: 404
      })
    })
  })
})
