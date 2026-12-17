import { createLogger } from '#/server/common/helpers/logging/logger.js'
import {
  maxTestFileBytes,
  ssclNotifications,
  ssclCollectFilesPath,
  ssclPulledFilesFlashKey,
  ssclTestFilePath,
  ssclTestFileTypeSessionKey,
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

/**
 * The file type to show as chosen: the one last sent, or the first.
 * @param {import('@hapi/hapi').Request} request
 */
const chosenFileType = (request) => {
  const lastSent = request.yar.get(ssclTestFileTypeSessionKey)
  return Object.hasOwn(ssclTestFileTypes, lastSent)
    ? lastSent
    : Object.keys(ssclTestFileTypes)[0]
}

export const ssclFileExchangeController = {
  handler(request, h) {
    const { notification, filename, received, failed } = request.query
    const fileType = chosenFileType(request)
    return h.view('sscl-file-exchange/index', {
      pageTitle: 'SSCL file exchange',
      heading: 'SSCL file exchange',
      notification,
      notifications: ssclNotifications,
      testFilePath: ssclTestFilePath,
      collectFilesPath: ssclCollectFilesPath,
      testFilename: filename,
      receivedCount: received,
      failedSteps: describeFailedSteps(failed),
      fileTypeItems: Object.entries(ssclTestFileTypes).map(([value, text]) => ({
        value,
        text,
        checked: value === fileType
      })),
      maxTestFileMb: maxTestFileBytes / bytesPerMb,
      pulledFiles: takePulledFiles(request)
    })
  }
}
