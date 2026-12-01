import joi from 'joi'

/**
 * @typedef {{ ok: boolean }} SsclStepResult
 * @typedef {{
 *   ok: boolean,
 *   pushed: SsclStepResult & { filename?: string },
 *   pushFolder: SsclStepResult,
 *   pulled: SsclStepResult & { files?: { status: string }[] }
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
  // When the whole exchange is ok, the pushed filename and pulled files are required.
  .when('.ok', {
    is: true,
    then: joi
      .object({
        pushed: joi.object({ filename: joi.string().required() }).unknown(),
        pulled: joi.object({ files: joi.array().required() }).unknown()
      })
      .unknown()
  })
