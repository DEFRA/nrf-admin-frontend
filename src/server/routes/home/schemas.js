import Joi from 'joi'

import { countField } from '#/server/common/validation/count-field.js'
import { referencePattern } from '#/server/common/validation/reference-pattern.js'

// Every ?notification=… redirect the app itself issues, plus the counts and
// reference those banners render. Anything else hitting `/` is unexpected.
export const homeQuerySchema = Joi.object({
  notification: Joi.string(),
  reference: Joi.string().pattern(referencePattern),
  deletedCount: countField,
  totalCount: countField
})
