import { getCapacityHeld } from '#/server/common/services/edp-capacity-held.js'
import { getEdps } from '#/server/common/services/impact-assessor-edps.js'

/**
 * @typedef {import('#/server/common/services/impact-assessor-edps.js').Edp & { remainingCapacity?: number }} EdpCapacity
 * remainingCapacity is left out when the units held could not be loaded
 */

/**
 * @param {import('#/server/common/services/impact-assessor-edps.js').Edp} edp
 * @returns {Promise<EdpCapacity>}
 */
const withRemainingCapacity = async (edp) => {
  const held = await getCapacityHeld(edp.id)
  return held.error
    ? edp
    : { ...edp, remainingCapacity: edp.capacity - held.capacityHeld }
}

/**
 * Each EDP with its original capacity and what remains once the units ring
 * fenced by submitted requests to use are taken off.
 *
 * @returns {Promise<{ edps: EdpCapacity[], errorMessage?: string }>}
 */
export const getEdpCapacities = async () => {
  const result = await getEdps()
  if (!result.edps) {
    return {
      edps: [],
      errorMessage: 'The EDPs could not be loaded. Check the logs for details.'
    }
  }

  const edps = await Promise.all(result.edps.map(withRemainingCapacity))
  return edps.some((edp) => edp.remainingCapacity === undefined)
    ? {
        edps,
        errorMessage:
          'The remaining capacity could not be loaded. Check the logs for details.'
      }
    : { edps }
}
