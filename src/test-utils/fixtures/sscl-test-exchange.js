export const ssclTestFilename = 'rainv_NRLINV_20261109173005.dat.pgp'

export const ssclTestReplyFilename = 'SSCL_REPLY.pgp'
export const ssclTestReplyContent = 'REPORT|NRL|dummy\nLINE|1\n'

export const ssclTestOtherFilename = 'SSCL_OTHER.pgp'
export const ssclTestOtherContent = 'REPORT|NRL|second\n'

/**
 * Which steps of the test exchange worked, and whether files come with content.
 * @typedef {object} TestExchangeOptions
 * @property {boolean} [pushOk]
 * @property {boolean} [pullOk]
 * @property {boolean} [content]
 */

/**
 * A backend POST /sftp/test-file response. With content, the first file
 * received comes back with its content, as it does outside prod.
 * @param {TestExchangeOptions} [options]
 * @returns {import('#/server/routes/sscl-file-exchange/schemas.js').SsclTestExchange}
 */
export const ssclTestExchangeResult = ({
  pushOk = true,
  pullOk = true,
  content = false
} = {}) => ({
  ok: pushOk && pullOk,
  pushed: pushOk ? { ok: true, filename: ssclTestFilename } : { ok: false },
  pushFolder: { ok: true, files: [] },
  pulled: {
    ok: pullOk,
    files: [
      {
        filename: ssclTestReplyFilename,
        size: 10,
        status: 'received',
        ...(content && {
          content: ssclTestReplyContent,
          contentTruncated: false
        })
      },
      {
        filename: ssclTestOtherFilename,
        size: 10,
        status: pullOk ? 'received' : 'unverified'
      }
    ],
    notProcessed: 0
  }
})

/**
 * A backend POST /sftp/test-pull response: the pull of a test exchange with
 * nothing pushed.
 * @param {{ pullOk?: boolean, content?: boolean }} [options]
 * @returns {import('#/server/routes/sscl-file-exchange/schemas.js').SsclTestPull}
 */
export const ssclTestPullResult = ({ pullOk = true, content = false } = {}) => {
  const { pulled } = ssclTestExchangeResult({ pullOk, content })
  return { ok: pullOk, pulled }
}

/** A backend POST /sftp/test-pull success that is missing the files pulled. */
export const ssclTestPullWithoutFiles = { ok: true, pulled: { ok: true } }

/**
 * A backend POST /sftp/test-pull success where both files received came back
 * with their content.
 * @returns {import('#/server/routes/sscl-file-exchange/schemas.js').SsclTestPull}
 */
export const ssclTestPullBothWithContent = () => {
  const { pulled } = ssclTestPullResult({ content: true })
  const [reply, other] = pulled.files
  return {
    ok: true,
    pulled: {
      ...pulled,
      files: [
        reply,
        { ...other, content: ssclTestOtherContent, contentTruncated: false }
      ]
    }
  }
}

/** A customer test file as an admin user might upload it. Made up. */
export const ssclTestCustomerUpload = Buffer.from('HDR|NRLCUST|1\nCUST|C0001\n')
