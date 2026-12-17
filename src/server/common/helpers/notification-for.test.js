import { notificationFor } from './notification-for.js'

const SAVED = 'saved'
const FAILED = 'failed'
const CONFLICT = 'conflict'
const CALL_FAILED = 'call failed'

describe('notificationFor', () => {
  it('gives the success key when the call worked', () => {
    expect(
      notificationFor({ result: {}, success: SAVED, failure: FAILED })
    ).toBe(SAVED)
  })

  it.each([
    [
      'answers with a status that has its own key',
      { error: CALL_FAILED, statusCode: 409 },
      CONFLICT
    ],
    [
      'answers with a status that has no key of its own',
      { error: CALL_FAILED, statusCode: 500 },
      FAILED
    ],
    ['does not answer', { error: CALL_FAILED }, FAILED]
  ])('gives the right key when the backend %s', (_title, result, expected) => {
    expect(
      notificationFor({
        result,
        success: SAVED,
        failure: FAILED,
        byStatus: { 409: CONFLICT }
      })
    ).toBe(expected)
  })
})
