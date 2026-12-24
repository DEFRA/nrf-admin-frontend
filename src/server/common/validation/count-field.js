import Joi from 'joi'

/** A count of things: a whole number, 0 or more */
export const countField = Joi.number().integer().min(0)
