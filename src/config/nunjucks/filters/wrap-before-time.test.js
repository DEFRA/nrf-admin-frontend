import { wrapBeforeTime } from './wrap-before-time.js'

describe('wrapBeforeTime', () => {
  it('leaves only the space before the time able to wrap', () => {
    expect(wrapBeforeTime('23 Mar 2026 at 14:30')).toBe(
      '23\u00a0Mar\u00a02026 at\u00a014:30'
    )
  })

  it('leaves an empty value empty', () => {
    expect(wrapBeforeTime('')).toBe('')
  })
})
