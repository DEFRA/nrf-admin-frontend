import joi from 'joi'

import { countField } from '#/server/common/validation/count-field.js'
import { ssclFileExchangeController } from './controller.js'
import { ssclTestFileController } from './test-file-controller.js'
import { ssclCollectFilesController } from './collect-files-controller.js'
import {
  maxTestFormBytes,
  ssclCollectFilesPath,
  ssclFileExchangePath,
  ssclNotifications,
  ssclTestFilePath,
  ssclTestFileTypes
} from './constants.js'
import { ssclTestFileSteps } from './steps.js'

const stepPattern = ssclTestFileSteps.join('|')

/** Sets up the routes used in the SSCL file exchange page. */
export const ssclFileExchange = {
  plugin: {
    name: 'ssclFileExchange',
    register(server) {
      server.route([
        {
          method: 'GET',
          path: ssclFileExchangePath,
          options: {
            validate: {
              query: joi.object({
                notification: joi
                  .string()
                  .valid(...Object.values(ssclNotifications)),
                filename: joi
                  .string()
                  .pattern(/^rainv_(NRLINV|NRLCUST)_\d{14}\.dat\.pgp$/),
                received: countField,
                failed: joi
                  .string()
                  .pattern(new RegExp(`^(${stepPattern})(,(${stepPattern}))*$`))
              })
            }
          },
          ...ssclFileExchangeController
        },
        {
          method: 'POST',
          path: ssclTestFilePath,
          options: {
            payload: {
              output: 'data',
              parse: true,
              multipart: true,
              maxBytes: maxTestFormBytes
            },
            validate: {
              payload: joi.object({
                fileType: joi
                  .string()
                  .valid(...Object.keys(ssclTestFileTypes))
                  .default('NRLINV'),
                // With no file chosen, hapi parses the empty file part as {}.
                testFile: joi.alternatives(joi.binary(), joi.object().length(0))
              })
            }
          },
          ...ssclTestFileController
        },
        {
          method: 'POST',
          path: ssclCollectFilesPath,
          options: {
            // The form has no fields: the CSRF token is taken off first.
            validate: { payload: joi.object({}) }
          },
          ...ssclCollectFilesController
        }
      ])
    }
  }
}
