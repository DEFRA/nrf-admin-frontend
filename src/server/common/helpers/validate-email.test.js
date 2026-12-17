import {
  emailWithNoAt,
  privateBetaUserEmailMessages,
  validPrivateBetaUserForm
} from '#/test-utils/fixtures/private-beta-users.js'
import { validateEmail } from './validate-email.js'

const messages = {
  missingMessage: privateBetaUserEmailMessages.missing,
  formatMessage: privateBetaUserEmailMessages.format
}

describe('validateEmail', () => {
  it('gives the email address, trimmed, when it is an email address', () => {
    expect(
      validateEmail({
        rawEmail: `  ${validPrivateBetaUserForm.email}  `,
        ...messages
      })
    ).toEqual({ value: validPrivateBetaUserForm.email })
  })

  it.each([undefined, ''])(
    'gives the missing message when given %j',
    (rawEmail) => {
      expect(validateEmail({ rawEmail, ...messages })).toEqual({
        error: privateBetaUserEmailMessages.missing
      })
    }
  )

  it('gives the format message when it is not an email address', () => {
    expect(validateEmail({ rawEmail: emailWithNoAt, ...messages })).toEqual({
      error: privateBetaUserEmailMessages.format
    })
  })
})
