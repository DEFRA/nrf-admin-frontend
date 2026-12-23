import { jiraTicketPattern } from '@defra/nrf-library'

const JIRA_BROWSE_URL = 'https://eaflood.atlassian.net/browse/'

/**
 * @param {string} rawTicket
 * @returns {{ value?: string, error?: string }} The ticket in upper case: NRF2- followed by 1 to 10 digits
 */
export function validateJiraTicket(rawTicket) {
  if (!rawTicket) {
    return { error: 'Enter the Jira ticket reference' }
  }
  const ticket = rawTicket.toUpperCase()
  if (!jiraTicketPattern.test(ticket)) {
    return { error: 'Enter a Jira ticket reference in the format NRF2-1234' }
  }
  return { value: ticket }
}

/**
 * @param {string | null | undefined} ticket
 * @returns {string | undefined} The ticket's Jira page, or undefined when there is no valid ticket
 */
export const jiraTicketUrl = (ticket) =>
  jiraTicketPattern.test(ticket ?? '')
    ? `${JIRA_BROWSE_URL}${ticket}`
    : undefined
