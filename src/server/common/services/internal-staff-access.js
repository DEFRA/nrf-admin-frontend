import { callBackend } from './nrf-backend.js'

/** @typedef {import('./nrf-backend.js').BackendFailure} BackendFailure */

const ENDPOINT = '/internal-staff-access'

/**
 * @typedef {object} InternalStaffAccess
 * @property {number} id
 * @property {string} email Defra ID email of the person with access
 * @property {string} accessType
 * @property {string} createdByEmail Entra ID email of the admin who added them
 * @property {string} createdByName Entra ID name of the admin who added them
 * @property {string} createdAt
 */

/**
 * @param {string} accessType
 * @returns {Promise<{ people: InternalStaffAccess[] } | BackendFailure>} newest first
 */
export async function getInternalStaffAccess(accessType) {
  const result = await callBackend({
    method: 'get',
    endpointPath: `${ENDPOINT}?accessType=${encodeURIComponent(accessType)}`,
    action: 'Unable to fetch internal staff access'
  })
  return result.error ? result : { people: result.payload }
}

/**
 * @param {object} params
 * @param {string} params.accessType
 * @param {string} params.email Defra ID email to give access
 * @param {string} params.createdByEmail Entra ID email of the signed-in admin
 * @param {string} params.createdByName Entra ID name of the signed-in admin
 * @returns {Promise<{ access: InternalStaffAccess } | BackendFailure>}
 */
export async function addInternalStaffAccess(params) {
  const result = await callBackend({
    method: 'post',
    endpointPath: ENDPOINT,
    body: params,
    action: 'Unable to add internal staff access'
  })
  return result.error ? result : { access: result.payload }
}

/**
 * @param {number} id
 * @returns {Promise<{ access: InternalStaffAccess } | BackendFailure>} the removed row
 */
export async function removeInternalStaffAccess(id) {
  const result = await callBackend({
    method: 'delete',
    endpointPath: `${ENDPOINT}/${id}`,
    action: 'Unable to remove internal staff access'
  })
  return result.error ? result : { access: result.payload }
}
