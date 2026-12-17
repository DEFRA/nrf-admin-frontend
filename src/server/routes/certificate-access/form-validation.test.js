import { validateStaffEmail } from './form-validation.js'

describe('validateStaffEmail', () => {
  it.each([
    'name@defra.gov.uk',
    'name@defra.onmicrosoft.com',
    'name@naturalengland.org.uk',
    'Name@DEFRA.GOV.UK'
  ])('accepts %s', (email) => {
    expect(validateStaffEmail(email)).toEqual({ value: email })
  })

  it("gives the form's own message when no email address was typed", () => {
    expect(validateStaffEmail('')).toEqual({
      error: 'Enter an email address'
    })
  })

  it("gives the form's own message when the email address is not one", () => {
    expect(validateStaffEmail('not-an-email').error).toBe(
      'Enter an email address in the correct format, like name@defra.gov.uk'
    )
  })

  it.each([
    'name@example.com',
    'name@defra.gov.uk.example.com',
    'name@notdefra.gov.uk'
  ])('rejects %s as not an allowed domain', (email) => {
    expect(validateStaffEmail(email).error).toBe(
      'Enter an email address ending in @defra.gov.uk, @defra.onmicrosoft.com, @naturalengland.org.uk'
    )
  })
})
