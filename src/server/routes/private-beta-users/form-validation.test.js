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
  it("gives the form's format message when the email address has no @", () => {
    expect(validatePrivateBetaUserEmail(emailWithNoAt)).toEqual({
      error: privateBetaUserEmailMessages.format
    })
  })

  it('accepts an email address on any domain', () => {
    expect(validatePrivateBetaUserEmail('Dev@Example.ORG')).toEqual({
      value: 'Dev@Example.ORG'
    })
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
