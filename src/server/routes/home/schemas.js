import Joi from 'joi'

import { countField } from '#/server/common/validation/count-field.js'
import { referencePattern } from '#/server/common/validation/reference-pattern.js'
import { homeNotifications } from './notifications.js'

// Only the notifications, counts and reference the app's own redirects send;
// anything else hitting `/` is unexpected.
export const homeQuerySchema = Joi.object({
  notification: Joi.string().valid(...Object.values(homeNotifications)),
  reference: Joi.string().pattern(referencePattern),
  deletedCount: countField,
  totalCount: countField
})
