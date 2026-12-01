import { describeFailedSteps, failedSteps } from './steps.js'
import { ssclTestExchangeResult } from '#/test-utils/fixtures/sscl-test-exchange.js'

describe('describeFailedSteps', () => {
  it.each([
    [undefined, ''],
    ['', ''],
    ['list', 'listing the push folder'],
    ['push,pull', "pushing the test file and pulling SSCL's files"],
    [
      'push,list,pull',
      "pushing the test file, listing the push folder and pulling SSCL's files"
    ],
    ['push,delete', 'pushing the test file'],
    ['constructor,__proto__,toString', ''],
    ['__proto__,pull', "pulling SSCL's files"]
  ])('describes %j as %j', (failed, description) => {
    expect(describeFailedSteps(failed)).toBe(description)
  })
})

describe('failedSteps', () => {
  it('names the steps whose result is not ok, in exchange order', () => {
    const exchange = {
      ...ssclTestExchangeResult({ pushOk: false, pullOk: false }),
      pushFolder: { ok: false }
    }

    expect(failedSteps(exchange)).toEqual(['push', 'list', 'pull'])
  })

  it('names no steps when every step is ok', () => {
    expect(failedSteps(ssclTestExchangeResult())).toEqual([])
  })
})
