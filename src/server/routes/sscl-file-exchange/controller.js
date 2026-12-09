import { createLogger } from '#/server/common/helpers/logging/logger.js'
import {
  maxTestFileBytes,
  ssclNotifications,
  ssclPulledFilesFlashKey,
  ssclTestFilePath,
  ssclTestFileTypes
} from './constants.js'
import { ssclPulledFilesSchema } from './schemas.js'
import { describeFailedSteps } from './steps.js'

const logger = createLogger()
const bytesPerMb = 1024 * 1024

/**
 * The files received in the last exchange, from the flash. Anything not in
 * the shape written is dropped rather than shown.
 * @param {import('@hapi/hapi').Request} request
 */
const takePulledFiles = (request) => {
  const { value, error } = ssclPulledFilesSchema.validate(
    request.yar.flash(ssclPulledFilesFlashKey) ?? []
  )
  if (error) {
    logger.warn(error, 'Ignoring unexpected SSCL received files in the session')
    return []
  }
  return value
}

export const ssclFileExchangeController = {
  handler(request, h) {
    const { notification, filename, received, failed } = request.query
    return h.view('sscl-file-exchange/index', {
      pageTitle: 'SSCL file exchange',
      heading: 'SSCL file exchange',
      notification,
      notifications: ssclNotifications,
      testFilePath: ssclTestFilePath,
      testFilename: filename,
      receivedCount: received,
      failedSteps: describeFailedSteps(failed),
      fileTypeItems: Object.entries(ssclTestFileTypes).map(
        ([value, text], index) => ({ value, text, checked: index === 0 })
      ),
      maxTestFileMb: maxTestFileBytes / bytesPerMb,
      pulledFiles: takePulledFiles(request)
    })
  }
}
