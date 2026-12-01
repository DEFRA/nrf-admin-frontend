export const ssclTestFilename = 'rainv_NRLINV_20261109173005.dat.pgp'

/**
 * A backend POST /sftp/test-file response.
 * @param {{ pushOk?: boolean, pullOk?: boolean }} [options]
 * @returns {import('#/server/routes/sscl-file-exchange/schemas.js').SsclTestExchange}
 */
export const ssclTestExchangeResult = ({
  pushOk = true,
  pullOk = true
} = {}) => ({
  ok: pushOk && pullOk,
  pushed: pushOk ? { ok: true, filename: ssclTestFilename } : { ok: false },
  pushFolder: { ok: true, files: [] },
  pulled: {
    ok: pullOk,
    files: [
      { filename: 'SSCL_REPLY.pgp', size: 10, status: 'received' },
      {
        filename: 'SSCL_OTHER.pgp',
        size: 10,
        status: pullOk ? 'received' : 'unverified'
      }
    ],
    notProcessed: 0
  }
})
