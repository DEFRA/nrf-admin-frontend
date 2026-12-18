import { describe, it, expect, vi } from 'vitest'
import { HttpResponse } from 'msw'

// Set before config.js is imported, since convict reads the environment then.
vi.hoisted(() => {
  process.env.IMPACT_ASSESSOR_API_KEY = 'api-key'
})

import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { captureOn, failWith } from '#/test-utils/msw-capture.js'
import { config } from '#/config/config.js'
import { testEdp, raisedCapacity } from '#/test-utils/fixtures/edps.js'
import { getEdp, getEdps, setEdpCapacity } from './impact-assessor-edps.js'

const apiUrl = config.get('impactAssessor.apiUrl')
const mswServer = setupMswServer()

const capture = captureOn(mswServer)

describe('impact assessor EDPs service', () => {
  describe('getEdps', () => {
    it('returns the EDPs, sending the api key', async () => {
      const requests = capture('get', `${apiUrl}/edps`, () =>
        HttpResponse.json([testEdp])
      )

      const result = await getEdps()

      expect(result).toEqual({ edps: [testEdp] })
      expect(requests[0].headers.get('x-api-key')).toBe('api-key')
    })

    it('reports the status code when the call fails', async () => {
      capture('get', `${apiUrl}/edps`, failWith(500, {}))

      expect(await getEdps()).toEqual({
        error: 'Unable to fetch EDPs',
        statusCode: 500,
        detail: undefined
      })
    })
  })

  describe('getEdp', () => {
    it('returns the EDP', async () => {
      capture('get', `${apiUrl}/edps/${testEdp.id}`, () =>
        HttpResponse.json(testEdp)
      )

      expect(await getEdp(testEdp.id)).toEqual({ edp: testEdp })
    })

    it('reports the status code when there is no such EDP', async () => {
      capture('get', `${apiUrl}/edps/${testEdp.id}`, failWith(404, {}))

      expect(await getEdp(testEdp.id)).toEqual({
        error: 'Unable to fetch EDP',
        statusCode: 404,
        detail: undefined
      })
    })
  })

  describe('setEdpCapacity', () => {
    const url = `${apiUrl}/test/edps/${testEdp.id}/capacity`

    it('sends the capacity as JSON and returns the EDP', async () => {
      const changed = { ...testEdp, capacity: raisedCapacity.value }
      const requests = capture('put', url, () => HttpResponse.json(changed))

      const result = await setEdpCapacity({
        edpId: testEdp.id,
        capacity: raisedCapacity.value
      })

      expect(result).toEqual({ edp: changed })
      expect(requests[0].headers.get('content-type')).toBe('application/json')
      expect(JSON.parse(requests[0].body)).toEqual({
        capacity: raisedCapacity.value
      })
    })

    it('reports the status code when the call fails', async () => {
      capture(
        'put',
        url,
        failWith(404, { detail: `No EDP with id ${testEdp.id}` })
      )

      expect(
        await setEdpCapacity({
          edpId: testEdp.id,
          capacity: raisedCapacity.value
        })
      ).toEqual({
        error: 'Unable to set EDP capacity',
        statusCode: 404,
        detail: `No EDP with id ${testEdp.id}`
      })
    })
  })
})
