import Joi from 'joi'

import { config } from '#/config/config.js'

const uploadIdPattern = /^[A-Za-z0-9_-]{8,128}$/
const subPathPattern = /^[A-Za-z0-9/_-]{1,200}$/
const maxMetadataKeyLength = 100
const maxMetadataValueLength = 1000

export const initiateBodySchema = Joi.object({
  // CDP Uploader redirects the browser here after upload; it is a path on this
  // service's own origin, so only relative URIs are accepted (e.g. /done).
  redirect: Joi.string().uri({ relativeOnly: true }).required(),
  metadata: Joi.object()
    .pattern(
      Joi.string().max(maxMetadataKeyLength),
      Joi.alternatives(
        Joi.string().max(maxMetadataValueLength),
        Joi.number(),
        Joi.boolean()
      )
    )
    .optional(),
  maxFileSize: Joi.number()
    .integer()
    .positive()
    .custom((value, helpers) => {
      const limit = config.get('cdpUploader.maxFileSize')
      return value > limit ? helpers.error('number.max', { limit }) : value
    })
    .optional(),
  s3SubPath: Joi.string().pattern(subPathPattern).optional()
})

export const uploadIdParamSchema = Joi.object({
  uploadId: Joi.string().pattern(uploadIdPattern).required()
})

export const listFilesQuerySchema = Joi.object({
  prefix: Joi.string().pattern(subPathPattern).optional(),
  maxKeys: Joi.number().integer().min(1).max(1000).optional(),
  token: Joi.string().max(4096).optional()
})
