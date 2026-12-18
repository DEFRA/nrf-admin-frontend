const JIRA_BROWSE_URL = 'https://eaflood.atlassian.net/browse/'

/** @param {string} ticket */
export const jiraTicketPage = (ticket) => `${JIRA_BROWSE_URL}${ticket}`

/** How a link to a Jira ticket says that it opens in a new tab */
export const opensInNewTab = '(opens in new tab)'
