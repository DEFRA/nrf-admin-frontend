import { formatNumber } from './format-number.js'

describe('formatNumber', () => {
  it.each([
    [80, '80'],
    [9876.25, '9,876.25'],
    [10.505, '10.505'],
    [1234567.125, '1,234,567.125']
  ])('shows %s as %s', (value, text) => {
    expect(formatNumber(value)).toBe(text)
  })
})
