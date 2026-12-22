import { HttpResponse } from 'msw'

import { heldUnits, testEdp } from '#/test-utils/fixtures/edps.js'
import { captureOn, failBackend } from '#/test-utils/msw-capture.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import { capacityHeldEndpoint } from '#/test-utils/stub-edp-capacity.js'
import { getCapacityHeld } from './edp-capacity-held.js'

const capture = captureOn(setupMswServer())
const url = capacityHeldEndpoint(testEdp.id)
const error = `Unable to fetch the capacity held in EDP ${testEdp.id}`

describe('EDP capacity held service', () => {
  it('returns the units held in the EDP', async () => {
    capture('get', url, () => HttpResponse.json({ capacityHeld: heldUnits }))

    expect(await getCapacityHeld(testEdp.id)).toEqual({
      capacityHeld: heldUnits
    })
  })

  it('reports the status code when the call fails', async () => {
    capture('get', url, failBackend)

    expect(await getCapacityHeld(testEdp.id)).toEqual({
      error,
      statusCode: 500
    })
  })

  it.each([
    ['has no units', {}],
    ['has null units', { capacityHeld: null }],
    ['has units that are not a number', { capacityHeld: String(heldUnits) }],
    ['has negative units', { capacityHeld: -1 }],
    ['has a fraction of a unit', { capacityHeld: 1.5 }],
    ['is empty', null]
  ])('reports a failure when the response %s', async (_, body) => {
    capture('get', url, () => HttpResponse.json(body))

    expect(await getCapacityHeld(testEdp.id)).toEqual({ error })
  })
})
