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

const pulled = step.keys({
  files: joi
    .array()
    .items(joi.object({ status: joi.string().required() }).unknown())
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
    pushed: step.keys({ filename: joi.string() }).required(),
    pushFolder: step.required(),
    pulled: pulled.required()
  })
  .unknown()
  // The success banner names the pushed file too.
  .when('.ok', {
    is: true,
    then: pulledFilesOnSuccess.keys({
      pushed: joi.object({ filename: joi.string().required() }).unknown()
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
    filename: joi.string().required(),
    content: joi.string().allow('').required(),
    contentTruncated: joi.boolean().required()
  })
)
