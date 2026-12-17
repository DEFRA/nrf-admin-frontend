import { requestorField } from './requestor-field.js'

describe('requestorField', () => {
  it('trims what was typed and removes angle brackets, and gives an empty string when nothing was', () => {
    expect(requestorField.validate('  <b>Tim</b> Berners-Lee ').value).toBe(
      'bTim/b Berners-Lee'
    )
    expect(requestorField.validate(undefined).value).toBe('')
    expect(requestorField.validate('').value).toBe('')
  })

  it.each([
    [1020, undefined],
    [1021, 'string.max']
  ])('treats %i characters as having the problem %s', (length, problem) => {
    expect(
      requestorField.validate('a'.repeat(length)).error?.details[0].type
    ).toBe(problem)
  })

  it('does not count the angle brackets it removes', () => {
    expect(
      requestorField.validate(`<${'a'.repeat(1020)}>`).error
    ).toBeUndefined()
  })
})
