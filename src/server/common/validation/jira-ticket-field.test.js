import { validPrivateBetaUserForm } from '#/test-utils/fixtures/private-beta-users.js'
import { jiraTicketField } from './jira-ticket-field.js'

describe('jiraTicketField', () => {
  const ticket = validPrivateBetaUserForm.jiraTicket

  it('trims what was typed, and gives an empty string when nothing was', () => {
    expect(jiraTicketField.validate(`  ${ticket} `).value).toBe(ticket)
    expect(jiraTicketField.validate(undefined).value).toBe('')
    expect(jiraTicketField.validate('').value).toBe('')
  })

  it.each([
    [50, undefined],
    [51, 'string.max']
  ])('treats %i characters as having the problem %s', (length, problem) => {
    expect(
      jiraTicketField.validate('a'.repeat(length)).error?.details[0].type
    ).toBe(problem)
  })
})
