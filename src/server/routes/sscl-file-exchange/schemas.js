import joi from 'joi'

/**
 * @typedef {{ ok: boolean }} SsclStepResult
 * @typedef {{
 *   ok: boolean,
 *   pushed: SsclStepResult & { filename?: string },
 *   pushFolder: SsclStepResult,
 *   pulled: SsclStepResult & {
 *     files?: {
 *       filename?: string,
 *       status: string,
 *       content?: string,
 *       contentTruncated?: boolean
 *     }[]
 *   }
 * }} SsclTestExchange
 */

const step = joi.object({ ok: joi.boolean().required() }).unknown()

/** The parts of a backend POST /sftp/test-file response the page reports on. */
export const ssclTestExchangeSchema = joi
  .object({
    ok: joi.boolean().required(),
    pushed: step.keys({ filename: joi.string() }).required(),
    pushFolder: step.required(),
    pulled: step
      .keys({
        files: joi
          .array()
          .items(joi.object({ status: joi.string().required() }).unknown())
      })
      .required()
  })
  .unknown()
  // The success banner names the pushed file and counts the pulled files, so a
  // success without them is an unexpected response, not a success.
  .when('.ok', {
    is: true,
    then: joi
      .object({
        pushed: joi.object({ filename: joi.string().required() }).unknown(),
        pulled: joi.object({ files: joi.array().required() }).unknown()
      })
      .unknown()
  })

/** The received files kept in the flash for the page after the redirect. */
export const ssclPulledFilesSchema = joi.array().items(
  joi.object({
    filename: joi.string().required(),
    content: joi.string().allow('').required(),
    contentTruncated: joi.boolean().required()
  })
)
