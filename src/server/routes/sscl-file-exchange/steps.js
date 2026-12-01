/**
 * The steps of a backend POST /sftp/test-file exchange: how each is described
 * in the problem banner, and where its outcome is in the backend's response.
 * @type {Record<string, {
 *   description: string,
 *   result: (exchange: import('./schemas.js').SsclTestExchange) => import('./schemas.js').SsclStepResult
 * }>}
 */
const steps = {
  push: {
    description: 'pushing the test file',
    result: (exchange) => exchange.pushed
  },
  list: {
    description: 'listing the push folder',
    result: (exchange) => exchange.pushFolder
  },
  pull: {
    description: "pulling SSCL's files",
    result: (exchange) => exchange.pulled
  }
}

export const ssclTestFileSteps = Object.keys(steps)

/**
 * The names of the steps that failed in a backend POST /sftp/test-file response.
 * @param {import('./schemas.js').SsclTestExchange} exchange
 */
export const failedSteps = (exchange) =>
  ssclTestFileSteps.filter((step) => !steps[step].result(exchange).ok)

/**
 * Describes the failed steps of an SSCL test exchange for the problem banner,
 * e.g. "push,pull" gives "pushing the test file and pulling SSCL's files".
 * @param {string} [failed] - comma-separated step names
 */
export const describeFailedSteps = (failed) => {
  const descriptions = (failed ?? '')
    .split(',')
    .filter((step) => Object.hasOwn(steps, step))
    .map((step) => steps[step].description)
  return new Intl.ListFormat('en-GB', { type: 'conjunction' }).format(
    descriptions
  )
}
