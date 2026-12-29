import { callBackend } from './nrf-backend.js'

/** @typedef {import('./nrf-backend.js').BackendFailure} BackendFailure */

const ENDPOINT = '/private-beta-users'

/**
 * @typedef {object} PrivateBetaUser
 * @property {number} id
 * @property {string} email Email address of the invited developer
 * @property {string} requestor Name of the person who asked for them to be invited
 * @property {string} jiraTicket Jira ticket of the request: NRF2- followed by 1 to 10 digits
 * @property {string} createdByEmail Entra ID email of the admin who added them
 * @property {string} createdByName Entra ID name of the admin who added them
 * @property {string} createdAt
 */

/**
 * @returns {Promise<{ users: PrivateBetaUser[] } | BackendFailure>} newest first
 */
export async function getPrivateBetaUsers() {
  const result = await callBackend({
    method: 'get',
    endpointPath: ENDPOINT,
    action: 'Unable to fetch private beta users'
  })
  return result.error ? result : { users: result.payload }
}

/**
 * @param {Omit<PrivateBetaUser, 'id' | 'createdAt'>} user
 * @returns {Promise<{ user: PrivateBetaUser } | BackendFailure>}
 */
export async function addPrivateBetaUser(user) {
  const result = await callBackend({
    method: 'post',
    endpointPath: ENDPOINT,
    body: user,
    action: 'Unable to add private beta user'
  })
  return result.error ? result : { user: result.payload }
}

/**
 * @param {number} id
 * @returns {Promise<{ user: PrivateBetaUser } | BackendFailure>} the removed user
 */
export async function removePrivateBetaUser(id) {
  const result = await callBackend({
    method: 'delete',
    endpointPath: `${ENDPOINT}/${id}`,
    action: 'Unable to remove private beta user'
  })
  return result.error ? result : { user: result.payload }
}
