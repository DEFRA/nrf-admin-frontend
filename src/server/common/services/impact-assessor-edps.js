import { callImpactAssessor } from './impact-assessor.js'

/** @typedef {import('./impact-assessor.js').ImpactAssessorFailure} ImpactAssessorFailure */

/**
 * @typedef {object} Edp
 * @property {number} id
 * @property {string} name
 * @property {string} startDate
 * @property {number} capacity The housing units the EDP can commit to
 */

/** @returns {Promise<{ edps: Edp[] } | ImpactAssessorFailure>} */
export async function getEdps() {
  const { payload, ...failure } = await callImpactAssessor({
    method: 'get',
    path: '/edps',
    action: 'Unable to fetch EDPs'
  })
  return payload ? { edps: payload } : failure
}

/**
 * @param {number} edpId
 * @returns {Promise<{ edp: Edp } | ImpactAssessorFailure>}
 */
export async function getEdp(edpId) {
  const { payload, ...failure } = await callImpactAssessor({
    method: 'get',
    path: `/edps/${edpId}`,
    action: 'Unable to fetch EDP'
  })
  return payload ? { edp: payload } : failure
}

/**
 * Sets the housing units an EDP can commit to. The impact assessor only
 * allows this outside production.
 * @param {{ edpId: number, capacity: number }} params
 * @returns {Promise<{ edp: Edp } | ImpactAssessorFailure>}
 */
export async function setEdpCapacity({ edpId, capacity }) {
  const { payload, ...failure } = await callImpactAssessor({
    method: 'put',
    path: `/test/edps/${edpId}/capacity`,
    body: { capacity },
    action: 'Unable to set EDP capacity'
  })
  return payload ? { edp: payload } : failure
}
