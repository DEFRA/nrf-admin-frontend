import { ssclTestExchangeSchema } from './schemas.js'
import { ssclTestExchangeResult } from '#/test-utils/fixtures/sscl-test-exchange.js'

describe('ssclTestExchangeSchema', () => {
  it.each([
    ['a successful exchange', ssclTestExchangeResult()],
    [
      'a failed push with no filename',
      ssclTestExchangeResult({ pushOk: false })
    ],
    [
      'a failed pull with no files',
      { ...ssclTestExchangeResult(), ok: false, pulled: { ok: false } }
    ]
  ])('accepts %s', (_case, exchange) => {
    expect(ssclTestExchangeSchema.validate(exchange).error).toBeUndefined()
  })

  it.each([
    [
      'success with no filename',
      { ...ssclTestExchangeResult(), pushed: { ok: true } }
    ],
    [
      'success with no pulled files',
      { ...ssclTestExchangeResult(), pulled: { ok: true } }
    ],
    ['a missing step', { ...ssclTestExchangeResult(), pushFolder: undefined }],
    [
      'a pulled file with no status',
      {
        ...ssclTestExchangeResult(),
        pulled: { ok: true, files: [{ filename: 'SSCL_REPLY.pgp' }] }
      }
    ],
    ['no body', null]
  ])('rejects %s', (_case, exchange) => {
    expect(ssclTestExchangeSchema.validate(exchange).error).toBeDefined()
  })
})
