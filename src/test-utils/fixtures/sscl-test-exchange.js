export const ssclTestFilename = 'rainv_NRLINV_20261109173005.dat.pgp'

export const ssclTestReplyFilename = 'SSCL_REPLY.pgp'
export const ssclTestReplyContent = 'REPORT|NRL|dummy\nLINE|1\n'

/**
 * A backend POST /sftp/test-file response. With content, the first file
 * received comes back with its content, as it does outside prod.
 * @param {{ pushOk?: boolean, pullOk?: boolean, content?: boolean }} [options]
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
        filename: 'SSCL_OTHER.pgp',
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

/** A customer test file as an admin user might upload it. Made up. */
export const ssclTestCustomerUpload = Buffer.from('HDR|NRLCUST|1\nCUST|C0001\n')
