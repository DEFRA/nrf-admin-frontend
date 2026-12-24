import joi from 'joi'

/**
 * @typedef {{ ok: boolean }} SsclStepResult
 * @typedef {SsclStepResult & {
 *   files?: {
 *     filename?: string,
 *     status: string,
 *     content?: string,
 *     contentTruncated?: boolean
 *   }[]
 * }} SsclPulled
 * @typedef {{
 *   ok: boolean,
 *   pushed: SsclStepResult & { filename?: string },
 *   pushFolder: SsclStepResult,
 *   pulled: SsclPulled
 * }} SsclTestExchange
 * @typedef {{ ok: boolean, pulled: SsclPulled }} SsclTestPull
 */

const step = joi.object({ ok: joi.boolean().required() }).unknown()

const maxFilenameLength = 255
const maxStatusLength = 50
const filename = joi.string().max(maxFilenameLength)
// The received files' contents are kept in the session flash for the page
// after the redirect, so each is capped to keep the session small
const maxPulledContentLength = 64 * 1024

const pulled = step.keys({
  files: joi
    .array()
    .items(
      joi
        .object({ status: joi.string().max(maxStatusLength).required() })
        .unknown()
    )
})

// The success banners count the pulled files, so a success without them is
// an unexpected response, not a success.
const pulledFilesOnSuccess = joi
  .object({
    pulled: joi.object({ files: joi.array().required() }).unknown()
  })
  .unknown()

/**
 * The parts of a backend POST /sftp/test-file response the page reports on.
 * @type {joi.ObjectSchema<SsclTestExchange>}
 */
export const ssclTestExchangeSchema = joi
  .object({
    ok: joi.boolean().required(),
    pushed: step.keys({ filename }).required(),
    pushFolder: step.required(),
    pulled: pulled.required()
  })
  .unknown()
  // The success banner names the pushed file too.
  .when('.ok', {
    is: true,
    then: pulledFilesOnSuccess.keys({
      pushed: joi.object({ filename: filename.required() }).unknown()
    })
  })

/**
 * The parts of a backend POST /sftp/test-pull response the page reports on.
 * @type {joi.ObjectSchema<SsclTestPull>}
 */
export const ssclTestPullSchema = joi
  .object({
    ok: joi.boolean().required(),
    pulled: pulled.required()
  })
  .unknown()
  .when('.ok', { is: true, then: pulledFilesOnSuccess })

/** The received files kept in the flash for the page after the redirect. */
export const ssclPulledFilesSchema = joi.array().items(
  joi.object({
    filename: filename.required(),
    content: joi.string().max(maxPulledContentLength).allow('').required(),
    contentTruncated: joi.boolean().required()
  })
)
