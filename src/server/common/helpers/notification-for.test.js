import { notificationFor } from './notification-for.js'

describe('notificationFor', () => {
  it('gives the success key when the call worked', () => {
    expect(
      notificationFor({ result: {}, success: 'saved', failure: 'failed' })
    ).toBe('saved')
  })

  it.each([
    [
      'answers with a status that has its own key',
      { error: 'call failed', statusCode: 409 },
      'conflict'
    ],
    [
      'answers with a status that has no key of its own',
      { error: 'call failed', statusCode: 500 },
      'failed'
    ],
    ['does not answer', { error: 'call failed' }, 'failed']
  ])('gives the right key when the backend %s', (_title, result, expected) => {
    expect(
      notificationFor({
        result,
        success: 'saved',
        failure: 'failed',
        byStatus: { 409: 'conflict' }
      })
    ).toBe(expected)
  })
})
