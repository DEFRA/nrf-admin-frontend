import {
  ssclPulledFilesSchema,
  ssclTestExchangeSchema,
  ssclTestPullSchema
} from './schemas.js'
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
    [
      'a pulled file status over 50 characters',
      {
        ...ssclTestExchangeResult(),
        pulled: {
          ok: true,
          files: [{ filename: ssclTestReplyFilename, status: 's'.repeat(51) }]
        }
      }
    ],
    [
      'a pushed filename over 255 characters',
      {
        ...ssclTestExchangeResult(),
        pushed: { ok: true, filename: 'f'.repeat(256) }
      }
    ],
    ['no body', null]
  ])('rejects %s', (_case, exchange) => {
    expect(ssclTestExchangeSchema.validate(exchange).error).toBeDefined()
  })
})

describe('ssclPulledFilesSchema', () => {
  const pulledFile = (fields) => ({
    filename: ssclTestReplyFilename,
    content: '',
    contentTruncated: false,
    ...fields
  })

  it('accepts a pulled file with empty content', () => {
    expect(ssclPulledFilesSchema.validate([pulledFile()]).error).toBeUndefined()
  })

  it.each([
    ['a filename over 255 characters', { filename: 'f'.repeat(256) }],
    ['content over 64 KiB', { content: 'c'.repeat(64 * 1024 + 1) }]
  ])('rejects %s', (_case, fields) => {
    expect(
      ssclPulledFilesSchema.validate([pulledFile(fields)]).error
    ).toBeDefined()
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
