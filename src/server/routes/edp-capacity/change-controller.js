import Boom from '@hapi/boom'
import Joi from 'joi'

import { statusCodes } from '#/server/common/constants/status-codes.js'
import { notificationFor } from '#/server/common/helpers/notification-for.js'
import {
  getEdp,
  setEdpCapacity
} from '#/server/common/services/impact-assessor-edps.js'
import { idParamSchema } from '#/server/common/validation/id-param-schema.js'
import { edpCapacityPath } from './constants.js'
import { saveFormState, takeFormState } from './form-state.js'
import { validateCapacity } from './form-validation.js'

/**
 * @param {number} id
 * @returns {Promise<import('#/server/common/services/impact-assessor-edps.js').Edp>}
 * @throws {Boom.Boom} not found when there is no EDP with this id, or bad
 * gateway when it could not be loaded
 */
const findEdp = async (id) => {
  const result = await getEdp(id)
  if (result.statusCode === statusCodes.notFound) {
    throw Boom.notFound(`No EDP with id ${id}`)
  }
  if (result.error) {
    throw Boom.badGateway('The EDP could not be loaded')
  }
  return result.edp
}

// Room for the largest capacity with its commas, and a little more
const MAX_CAPACITY_LENGTH = 20

export const changeEdpCapacityFormController = {
  options: {
    validate: { params: idParamSchema }
  },
  async handler(request, h) {
    const edp = await findEdp(request.params.id)
    const { values, errors } = takeFormState({
      request,
      capacity: edp.capacity
    })

    return h.view('edp-capacity/change', {
      pageTitle: `Change the capacity of ${edp.name}`,
      heading: `Change the capacity of ${edp.name}`,
      backHref: edpCapacityPath,
      formAction: request.path,
      values,
      errors,
      errorList: errors.capacity
        ? [{ text: errors.capacity, href: '#capacity' }]
        : []
    })
  }
}

export const changeEdpCapacityController = {
  options: {
    validate: {
      params: idParamSchema,
      payload: Joi.object({
        capacity: Joi.string().allow('').max(MAX_CAPACITY_LENGTH).required()
      })
    }
  },
  async handler(request, h) {
    const { error, value } = validateCapacity(request.payload.capacity)
    if (error) {
      saveFormState({
        request,
        state: {
          values: { capacity: request.payload.capacity },
          errors: { capacity: error }
        }
      })
      // The empty fragment clears a #main-content left by the skip link, which
      // would otherwise take focus away from the error summary
      return h.redirect(`${request.path}#`).code(statusCodes.redirectAfterPost)
    }

    const result = await setEdpCapacity({
      edpId: request.params.id,
      capacity: value
    })
    const notification = notificationFor({
      result,
      success: 'capacity-changed',
      failure: 'capacity-error'
    })
    return h
      .redirect(`${edpCapacityPath}?notification=${notification}`)
      .code(statusCodes.redirectAfterPost)
  }
}
