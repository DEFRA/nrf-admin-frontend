import { HttpResponse } from 'msw'

import {
  edpsNotLoaded,
  heldUnits,
  remainingNotLoaded,
  remainingUnits,
  secondEdp,
  testEdp
} from '#/test-utils/fixtures/edps.js'
import {
  captureOn,
  failBackend,
  failImpactAssessor
} from '#/test-utils/msw-capture.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import {
  capacityHeldEndpoint,
  edpCapacityHandlers,
  edpsEndpoint
} from '#/test-utils/stub-edp-capacity.js'
import { getEdpCapacities } from './get-edp-capacities.js'

const mswServer = setupMswServer()
const capture = captureOn(mswServer)

describe('getEdpCapacities', () => {
  beforeEach(() => {
    mswServer.use(...edpCapacityHandlers({ [testEdp.id]: heldUnits }))
  })

  it('takes the units held in each EDP off its own capacity', async () => {
    expect(await getEdpCapacities()).toEqual({
      edps: [
        { ...testEdp, remainingCapacity: remainingUnits },
        { ...secondEdp, remainingCapacity: secondEdp.capacity }
      ]
    })
  })

  it('leaves out only the remaining capacity that could not be loaded', async () => {
    capture('get', capacityHeldEndpoint(testEdp.id), failBackend)

    expect(await getEdpCapacities()).toEqual({
      edps: [testEdp, { ...secondEdp, remainingCapacity: secondEdp.capacity }],
      errorMessage: remainingNotLoaded
    })
  })

  it.each([
    ['the call fails', failImpactAssessor],
    ['the response is empty', () => HttpResponse.json(null)]
  ])('returns no EDPs and an error when %s', async (_, respond) => {
    capture('get', edpsEndpoint(), respond)

    expect(await getEdpCapacities()).toEqual({
      edps: [],
      errorMessage: edpsNotLoaded
    })
  })
})
