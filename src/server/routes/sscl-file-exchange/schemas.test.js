import { ssclTestExchangeSchema, ssclTestPullSchema } from './schemas.js'
import {
  ssclTestExchangeResult,
  ssclTestPullResult,
  ssclTestPullWithoutFiles,
  ssclTestReplyFilename
} from '#/test-utils/fixtures/sscl-test-exchange.js'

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
        pulled: { ok: true, files: [{ filename: ssclTestReplyFilename }] }
      }
    ],
    ['no body', null]
  ])('rejects %s', (_case, exchange) => {
    expect(ssclTestExchangeSchema.validate(exchange).error).toBeDefined()
  })
})

describe('ssclTestPullSchema', () => {
  it.each([
    ['a successful pull', ssclTestPullResult()],
    ['a failed pull with no files', { ok: false, pulled: { ok: false } }]
  ])('accepts %s', (_case, pull) => {
    expect(ssclTestPullSchema.validate(pull).error).toBeUndefined()
  })

  it.each([
    ['success with no pulled files', ssclTestPullWithoutFiles],
    ['no pull result', { ok: true }],
    [
      'a pulled file with no status',
      {
        ok: true,
        pulled: { ok: true, files: [{ filename: ssclTestReplyFilename }] }
      }
    ],
    ['no body', null]
  ])('rejects %s', (_case, pull) => {
    expect(ssclTestPullSchema.validate(pull).error).toBeDefined()
  })
})
