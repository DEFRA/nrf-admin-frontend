import Joi from 'joi'

import { countField } from '#/server/common/validation/count-field.js'
import { createLogger } from '../helpers/logging/logger.js'
import { callBackend } from './nrf-backend.js'

const logger = createLogger()

/** @typedef {import('./nrf-backend.js').BackendFailure} BackendFailure */

const responseSchema = Joi.object({
  capacityHeld: countField.strict().required()
})
  .unknown()
  .required()

/**
 * The housing units ring fenced in the EDP by submitted requests to use. A
 * response without a valid number of units is a failure, so the page never
 * shows a remaining capacity worked out from it.
 *
 * @param {number} edpId
 * @returns {Promise<{ capacityHeld: number, error?: undefined } | BackendFailure>}
 */
export async function getCapacityHeld(edpId) {
  const action = `Unable to fetch the capacity held in EDP ${edpId}`
  const result = await callBackend({
    method: 'get',
    endpointPath: `/edps/${edpId}/capacity-held`,
    action
  })
  if (result.error) {
    return result
  }

  const { value, error } = responseSchema.validate(result.payload)
  if (error) {
    logger.error(error, `${action} - invalid response`)
    return { error: action }
  }
  return { capacityHeld: value.capacityHeld }
}
