import { within } from '@testing-library/dom'

import {
  jiraTicketPage,
  opensInNewTab
} from '#/test-utils/fixtures/jira-ticket.js'
import { newerPrivateBetaUser } from '#/test-utils/fixtures/private-beta-users.js'
import { renderComponent } from '#/test-helpers/component-helpers.js'

describe('Jira ticket link component', () => {
  const ticket = newerPrivateBetaUser.jiraTicket

  it('links to the ticket in Jira, in a new tab, and says so', () => {
    const document = renderComponent('jira-ticket-link', {
      ticket,
      url: jiraTicketPage(ticket)
    })

    const page = within(document.body)
    const link = page.getByRole('link', {
      name: `${ticket} ${opensInNewTab}`
    })
    expect(link).toHaveAttribute('href', jiraTicketPage(ticket))
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('shows the ticket as plain text when it has no page in Jira', () => {
    const document = renderComponent('jira-ticket-link', { ticket })

    const page = within(document.body)
    expect(page.queryByRole('link')).toBeNull()
    expect(page.getByText(ticket)).toBeInTheDocument()
  })
})
