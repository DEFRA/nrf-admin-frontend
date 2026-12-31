import { callImpactAssessor } from './impact-assessor.js'

/**
 * @typedef {object} InflationIndex
 * @property {string} id
 * @property {number} chargingYear
 * @property {number} cilIndex
 * @property {number} indexFactor
 * @property {string} effectiveFrom 1 January 00:00 UTC of chargingYear
 * @property {string} createdAt
 * @property {string} comment
 * @property {string | null} requestor Null on an index saved before requestors were recorded
 * @property {string | null} jiraTicket Null on an index saved before tickets were recorded
 * @property {string} staffId
 * @property {string} staffFullName
 * @property {string} staffEmail
 */

/**
 * @typedef {object} InflationIndexHistoryEntry The record of one index addition
 * @property {string} id
 * @property {string} inflationIndexId The index that was added, which may since have been deleted
 * @property {number} chargingYear
 * @property {number} cilIndex
 * @property {number} indexFactor
 * @property {string} comment
 * @property {string | null} requestor
 * @property {string | null} jiraTicket
 * @property {string} staffId
 * @property {string} staffFullName
 * @property {string} staffEmail
 * @property {string} createdAt When the index was added
 */

/** @returns {Promise<{ inflationIndexes?: InflationIndex[] } & Partial<import('./impact-assessor.js').ImpactAssessorFailure>>} */
export async function getInflationIndexes() {
  const { payload, ...failure } = await callImpactAssessor({
    method: 'get',
    path: '/inflation-indexes',
    action: 'Unable to fetch inflation indexes'
  })
  return payload ? { inflationIndexes: payload } : failure
}

/** @returns {Promise<{ history?: InflationIndexHistoryEntry[] } & Partial<import('./impact-assessor.js').ImpactAssessorFailure>>} */
export async function getInflationIndexHistory() {
  const { payload, ...failure } = await callImpactAssessor({
    method: 'get',
    path: '/inflation-indexes/history',
    action: 'Unable to fetch the inflation index change history'
  })
  return payload ? { history: payload } : failure
}

/**
 * The fields of an inflation index the impact assessor saves, in camelCase.
 * The charging year is fixed once added, so a change leaves it out.
 * @typedef {object} InflationIndexFields
 * @property {number} [chargingYear]
 * @property {number} cilIndex
 * @property {string} requestor
 * @property {string} jiraTicket
 * @property {string} comment
 * @property {string} staffId
 * @property {string} staffFullName
 * @property {string} staffEmail
 */

/**
 * @param {InflationIndexFields} body the body for the impact assessor POST /inflation-indexes
 */
export async function addInflationIndex(body) {
  const { payload, ...failure } = await callImpactAssessor({
    method: 'post',
    path: '/inflation-indexes',
    body,
    action: 'Unable to add inflation index'
  })
  return payload ? { inflationIndex: payload } : failure
}

/**
 * @param {object} params
 * @param {string} params.id
 * @param {InflationIndexFields} params.changes the body for the impact assessor PATCH /inflation-indexes/{id}
 */
export async function updateInflationIndex({ id, changes }) {
  const { payload, ...failure } = await callImpactAssessor({
    method: 'patch',
    path: `/inflation-indexes/${id}`,
    body: changes,
    action: 'Unable to change inflation index'
  })
  return payload ? { inflationIndex: payload } : failure
}

/** @param {string} id */
export async function deleteInflationIndex(id) {
  const { error, ...failure } = await callImpactAssessor({
    method: 'delete',
    path: `/inflation-indexes/${id}`,
    action: 'Unable to delete inflation index'
  })
  return error ? { error, ...failure } : { deleted: true }
}
