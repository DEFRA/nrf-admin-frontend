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

  it.each([undefined, ''])('asks for an email when given %j', (email) => {
    expect(validateStaffEmail(email)).toEqual({
      error: 'Enter an email address'
    })
  })

  it.each(['not-an-email', 'name@', 'two words@defra.gov.uk', '@defra.gov.uk'])(
    'rejects %s as not an email address',
    (email) => {
      expect(validateStaffEmail(email).error).toBe(
        'Enter an email address in the correct format, like name@defra.gov.uk'
      )
    }
  )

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
