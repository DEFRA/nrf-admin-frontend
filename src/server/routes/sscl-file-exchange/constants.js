export const ssclFileExchangePath = '/sscl-file-exchange'
export const ssclTestFilePath = `${ssclFileExchangePath}/test-file`
export const ssclCollectFilesPath = `${ssclFileExchangePath}/collect-files`

export const ssclNotifications = {
  sent: 'sscl-test-file-sent',
  problem: 'sscl-test-file-problem',
  disabled: 'sscl-test-file-disabled',
  error: 'sscl-test-file-error',
  tooLarge: 'sscl-test-file-too-large',
  collected: 'sscl-files-collected',
  collectError: 'sscl-collect-files-error'
}

/** The test files SSCL accept from NRF, by the file type in their names. */
export const ssclTestFileTypes = {
  NRLINV: 'Invoice',
  NRLCUST: 'Customer'
}

/** The largest test file that can be uploaded. The backend has the same limit. */
export const maxTestFileBytes = 1024 * 1024

/**
 * The largest form the page accepts. Larger uploads are refused by hapi with
 * a 413 before the handler can say why, so this is well over maxTestFileBytes:
 * a file between the two gets the page's own message.
 */
export const maxTestFormBytes = 10 * maxTestFileBytes

/** Flash key for the files received in the last exchange, with their content. */
export const ssclPulledFilesFlashKey = 'ssclPulledFiles'

// The file type last sent, so the page keeps it chosen after the redirect.
export const ssclTestFileTypeSessionKey = 'ssclTestFileType'
