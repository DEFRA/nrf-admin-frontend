import { http, HttpResponse } from 'msw'

import { config } from '#/config/config.js'
import { secondEdp, testEdp } from './fixtures/edps.js'

export const edpsEndpoint = () => `${config.get('impactAssessor.apiUrl')}/edps`

/** @param {number} edpId */
export const setCapacityEndpoint = (edpId) =>
  `${config.get('impactAssessor.apiUrl')}/test/edps/${edpId}/capacity`

/** @param {number | string} edpId an MSW path parameter matches every EDP */
export const capacityHeldEndpoint = (edpId) =>
  `${config.get('backend.apiUrl')}/edps/${edpId}/capacity-held`

/**
 * Handlers for the impact assessor's GET /edps and GET /edps/{edp_id}, with
 * the two test EDPs, and the backend's GET /edps/{id}/capacity-held.
 *
 * @param {Record<number, number>} [heldByEdpId] an EDP left out holds 0 units
 * @returns {import('msw').HttpHandler[]}
 */
export const edpCapacityHandlers = (heldByEdpId = {}) => {
  const edps = [testEdp, secondEdp]
  return [
    http.get(edpsEndpoint(), () => HttpResponse.json(edps)),
    http.get(`${edpsEndpoint()}/:edpId`, ({ params }) => {
      const edp = edps.find(({ id }) => id === Number(params.edpId))
      return edp
        ? HttpResponse.json(edp)
        : HttpResponse.json(
            { detail: `No EDP with id ${params.edpId}` },
            { status: 404 }
          )
    }),
    http.get(capacityHeldEndpoint(':edpId'), ({ params }) =>
      HttpResponse.json({
        capacityHeld: heldByEdpId[Number(params.edpId)] ?? 0
      })
    )
  ]
}
