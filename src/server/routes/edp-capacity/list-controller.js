import Joi from 'joi'

import { changeEdpCapacityPath } from './constants.js'
import { getEdpCapacities } from './get-edp-capacities.js'
import { notifications } from './notifications.js'

/** @param {number} units */
const formatUnits = (units) => units.toLocaleString('en-GB')

export const listEdpCapacityController = {
  options: {
    validate: {
      query: Joi.object({
        notification: Joi.string().valid(...Object.keys(notifications))
      })
    }
  },
  async handler(request, h) {
    const { edps, errorMessage } = await getEdpCapacities()

    return h.view('edp-capacity/index', {
      pageTitle: 'EDP capacity',
      heading: 'EDP capacity',
      banner: notifications[request.query.notification],
      errorMessage,
      edps: edps.map((edp) => ({
        name: edp.name,
        originalCapacityText: formatUnits(edp.capacity),
        remainingCapacityText:
          edp.remainingCapacity === undefined
            ? 'Not available'
            : formatUnits(edp.remainingCapacity),
        changePath: changeEdpCapacityPath(edp.id)
      }))
    })
  }
}
