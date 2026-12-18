import { signedInStaff } from './base-prices.js'

const { email, displayName } = signedInStaff.credentials

/** The signed-in staff member as the audit trail records them */
export const auditedSignedInStaff = {
  id: signedInStaff.credentials.id,
  name: displayName,
  email
}

/** The audit actions for a change to the private beta users list */
export const privateBetaUserAuditActions = {
  added: 'add-private-beta-user',
  removed: 'remove-private-beta-user'
}

const newestRequest = {
  requestor: 'Ada Lovelace',
  jiraTicket: 'NRF2-1600'
}

export const newerPrivateBetaUser = {
  id: 8,
  email: 'Sam.Developer@example.com',
  ...newestRequest,
  createdByEmail: email,
  createdByName: displayName,
  createdAt: '2026-12-10T14:45:00Z'
}

export const olderPrivateBetaUser = {
  id: 7,
  email: 'pat@example.org',
  requestor: 'Tim Berners-Lee',
  jiraTicket: 'NRF2-1700',
  createdByEmail: 'margaret.hamilton@defra.gov.uk',
  createdByName: 'Margaret Hamilton',
  createdAt: '2026-06-15T08:05:00Z'
}

/** What the add form accepts for a user who is not on the list yet */
export const validPrivateBetaUserForm = {
  email: 'New.Developer@example.com',
  ...newestRequest
}

/** An email address with no @, the story's example of one in the wrong format */
export const emailWithNoAt = 'jane.smith'

/** The newest request's Jira ticket as someone may type it, in lower case */
export const lowerCaseJiraTicket = newestRequest.jiraTicket.toLowerCase()

/** What the private beta users pages say about an email address that is wrong */
export const privateBetaUserEmailMessages = {
  missing: 'Enter an email address',
  format: 'Enter an email address in the correct format, like name@example.com'
}

/** The banners of the private beta users list page */
export const privateBetaUserBanners = {
  added: 'Private beta user added.',
  removed: 'Private beta user removed.',
  duplicate: 'That email address is already on the list.',
  notFound: 'That email address is no longer on the list.',
  error: 'The change was not saved. Check the logs for details.'
}
