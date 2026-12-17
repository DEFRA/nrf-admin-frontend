import {
  emailWithNoAt,
  lowerCaseJiraTicket,
  privateBetaUserEmailMessages,
  validPrivateBetaUserForm
} from '#/test-utils/fixtures/private-beta-users.js'
import {
  validateAddForm,
  validatePrivateBetaUserEmail,
  validateRemoveForm
} from './form-validation.js'

describe('validatePrivateBetaUserEmail', () => {
  it('accepts an email address on any domain, trimmed', () => {
    expect(validatePrivateBetaUserEmail(' Dev@Example.ORG ')).toEqual({
      value: 'Dev@Example.ORG'
    })
  })

  it.each([undefined, ''])('asks for one when given %j', (email) => {
    expect(validatePrivateBetaUserEmail(email)).toEqual({
      error: privateBetaUserEmailMessages.missing
    })
  })

  it('rejects an email address with no @ as not an email address', () => {
    expect(validatePrivateBetaUserEmail(emailWithNoAt).error).toBe(
      privateBetaUserEmailMessages.format
    )
  })
})

describe('validateAddForm', () => {
  it('gives the email address and the request details when every field is filled in', () => {
    expect(validateAddForm({ payload: validPrivateBetaUserForm })).toEqual({
      errors: {},
      value: validPrivateBetaUserForm
    })
  })

  it('gives the Jira ticket in upper case', () => {
    const { value } = validateAddForm({
      payload: { ...validPrivateBetaUserForm, jiraTicket: lowerCaseJiraTicket }
    })

    expect(value).toEqual(validPrivateBetaUserForm)
  })

  it.each(['email', 'requestor', 'jiraTicket'])(
    'reports only the missing %s',
    (field) => {
      expect(
        validateAddForm({
          payload: { ...validPrivateBetaUserForm, [field]: '' }
        })
      ).toEqual({ errors: { [field]: expect.any(String) } })
    }
  )

  it('reports every missing field at once and gives no value', () => {
    expect(
      validateAddForm({ payload: { email: '', requestor: '', jiraTicket: '' } })
    ).toEqual({
      errors: {
        email: privateBetaUserEmailMessages.missing,
        requestor: expect.any(String),
        jiraTicket: expect.any(String)
      }
    })
  })
})

describe('validateRemoveForm', () => {
  const validRemoveForm = {
    requestor: validPrivateBetaUserForm.requestor,
    jiraTicket: validPrivateBetaUserForm.jiraTicket
  }

  it('gives the request details when every field is filled in', () => {
    expect(validateRemoveForm({ payload: validRemoveForm })).toEqual({
      errors: {},
      value: validRemoveForm
    })
  })

  it.each(['requestor', 'jiraTicket'])(
    'reports only the missing %s',
    (field) => {
      expect(
        validateRemoveForm({ payload: { ...validRemoveForm, [field]: '' } })
      ).toEqual({ errors: { [field]: expect.any(String) } })
    }
  )
})
