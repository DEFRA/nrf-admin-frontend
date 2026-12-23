import { config } from '#/config/config.js'
import {
  allowedStaffEmails,
  configuredAllowedEmails,
  defaultAllowedEmailsText,
  disallowedStaffEmails
} from '#/test-utils/fixtures/certificate-access.js'

import { allowedEmailsText, validateStaffEmail } from './form-validation.js'

describe('validateStaffEmail', () => {
  it.each(allowedStaffEmails)('accepts %s', (email) => {
    expect(validateStaffEmail(email)).toEqual({ value: email })
  })

  it('asks for an email address when none is typed', () => {
    expect(validateStaffEmail('')).toEqual({
      error: 'Enter an email address'
    })
  })

  it("gives the form's format message when the email address has no @", () => {
    expect(validateStaffEmail('not-an-email').error).toBe(
      'Enter an email address in the correct format, like name@defra.gov.uk'
    )
  })

  it.each(disallowedStaffEmails)(
    'rejects %s as not an allowed domain',
    (email) => {
      expect(validateStaffEmail(email).error).toBe(
        `Enter an email address ending in ${defaultAllowedEmailsText}`
      )
    }
  )
})

describe('when the allowed emails are configured', () => {
  const configured = config.get('certificateAccess.allowedEmails')
  const [allowedDomain, allowedAddress] = configuredAllowedEmails

  afterEach(() => {
    config.set('certificateAccess.allowedEmails', configured)
  })

  it.each([`name${allowedDomain}`, allowedAddress])('accepts %s', (email) => {
    config.set('certificateAccess.allowedEmails', configuredAllowedEmails)

    expect(validateStaffEmail(email)).toEqual({ value: email })
  })

  it.each([allowedStaffEmails[0], `other${allowedDomain}x`])(
    'rejects %s, naming the configured emails',
    (email) => {
      config.set('certificateAccess.allowedEmails', configuredAllowedEmails)

      expect(validateStaffEmail(email).error).toBe(
        `Enter an email address ending in ${allowedDomain} or ${allowedAddress}`
      )
    }
  )

  it('ignores spaces around entries and blank entries', () => {
    config.set('certificateAccess.allowedEmails', [
      ` ${allowedDomain} `,
      '',
      allowedAddress
    ])

    expect(allowedEmailsText()).toBe(`${allowedDomain} or ${allowedAddress}`)
  })
})
