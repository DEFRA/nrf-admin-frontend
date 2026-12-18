import { validateEmail } from './validate-email.js'

const email = 'someone@example.org'
const messages = {
  missingMessage: 'Nothing was typed',
  formatMessage: 'Not an email address'
}

describe('validateEmail', () => {
  it('gives the email address, trimmed, when it is an email address', () => {
    expect(validateEmail({ rawEmail: `  ${email}  `, ...messages })).toEqual({
      value: email
    })
  })

  it.each([undefined, ''])(
    "gives the form's missing message when given %j",
    (rawEmail) => {
      expect(validateEmail({ rawEmail, ...messages })).toEqual({
        error: messages.missingMessage
      })
    }
  )

  it("gives the form's format message when it is not an email address", () => {
    expect(
      validateEmail({ rawEmail: 'no-at-sign.example.com', ...messages })
    ).toEqual({ error: messages.formatMessage })
  })
})
