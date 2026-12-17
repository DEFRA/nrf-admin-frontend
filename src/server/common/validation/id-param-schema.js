import Joi from 'joi'
import { maxInteger } from '@defra/nrf-library'

/** The id of a record in a route's path, within the range the backend stores */
export const idParamSchema = Joi.object({
  id: Joi.number().integer().positive().max(maxInteger).required()
})
