import { emailInputField } from './email-input-field.js'

describe('emailInputField', () => {
  it('trims what was typed, and gives an empty string when nothing was', () => {
    expect(emailInputField.validate('  dev@example.org  ').value).toBe(
      'dev@example.org'
    )
    expect(emailInputField.validate(undefined).value).toBe('')
    expect(emailInputField.validate('').value).toBe('')
  })

  it.each([
    [300, undefined],
    [301, 'string.max']
  ])('treats %i characters as having the problem %s', (length, problem) => {
    expect(
      emailInputField.validate('a'.repeat(length)).error?.details[0].type
    ).toBe(problem)
  })
})
