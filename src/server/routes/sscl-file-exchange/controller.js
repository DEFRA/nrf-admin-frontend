import joi from 'joi'

import { ssclNotifications, ssclTestFilePath } from './constants.js'
import { describeFailedSteps, ssclTestFileSteps } from './steps.js'

const stepPattern = ssclTestFileSteps.join('|')

export const ssclFileExchangeController = {
  options: {
    validate: {
      query: joi.object({
        notification: joi.string().valid(...Object.values(ssclNotifications)),
        filename: joi.string().pattern(/^rainv_NRLINV_\d{14}\.dat\.pgp$/),
        received: joi.number().integer().min(0),
        failed: joi
          .string()
          .pattern(new RegExp(`^(${stepPattern})(,(${stepPattern}))*$`)),
        mock: joi.boolean()
      })
    }
  },
  handler(request, h) {
    const { notification, filename, received, failed, mock } = request.query
    return h.view('sscl-file-exchange/index', {
      pageTitle: 'SSCL file exchange',
      heading: 'SSCL file exchange',
      notification,
      notifications: ssclNotifications,
      testFilePath: ssclTestFilePath,
      testFilename: filename,
      receivedCount: received,
      failedSteps: describeFailedSteps(failed),
      mock
    })
  }
}
