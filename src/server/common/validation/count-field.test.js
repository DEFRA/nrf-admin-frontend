import { countField } from './count-field.js'

describe('countField', () => {
  it.each([
    [0, undefined],
    [12, undefined],
    [-1, 'number.min'],
    [1.5, 'number.integer'],
    ['lots', 'number.base']
  ])('treats %j as having the problem %s', (count, problem) => {
    expect(countField.validate(count).error?.details[0].type).toBe(problem)
  })
})
