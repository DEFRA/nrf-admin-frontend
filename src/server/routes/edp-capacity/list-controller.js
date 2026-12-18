import Joi from 'joi'

import { getEdps } from '#/server/common/services/impact-assessor-edps.js'
import { changeEdpCapacityPath } from './constants.js'
import { notifications } from './notifications.js'

export const listEdpCapacityController = {
  options: {
    validate: {
      query: Joi.object({
        notification: Joi.string().valid(...Object.keys(notifications))
      })
    }
  },
  async handler(request, h) {
    const result = await getEdps()

    return h.view('edp-capacity/index', {
      pageTitle: 'EDP capacity',
      heading: 'EDP capacity',
      banner: notifications[request.query.notification],
      errorMessage: result.error
        ? 'The EDPs could not be loaded. Check the logs for details.'
        : undefined,
      edps: (result.edps ?? []).map((edp) => ({
        ...edp,
        capacityText: edp.capacity.toLocaleString('en-GB'),
        changePath: changeEdpCapacityPath(edp.id)
      }))
    })
  }
}
