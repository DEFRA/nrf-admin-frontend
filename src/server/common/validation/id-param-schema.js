import Joi from 'joi'

/** The id of a record in a route's path */
export const idParamSchema = Joi.object({
  id: Joi.number().integer().positive().required()
})
