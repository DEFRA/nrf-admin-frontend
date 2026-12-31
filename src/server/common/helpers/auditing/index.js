import { audit } from '@defra/cdp-auditing'
import { auditEvents } from '../../constants/audit-events.js'

export function auditSignIn(user) {
  audit({
    event: {
      category: auditEvents.admin.category,
      action: auditEvents.admin.signIn
    },
    context: { user }
  })
}

export function auditSignOut(user) {
  audit({
    event: {
      category: auditEvents.admin.category,
      action: auditEvents.admin.signOut
    },
    context: { user }
  })
}

/**
 * @typedef {object} AuditedAdmin
 * @property {string} id
 * @property {string} name
 * @property {string} email
 */

/**
 * A signed-in admin, as the session holds them.
 * @typedef {object} SignedInAdmin
 * @property {string} id
 * @property {string} displayName
 * @property {string} email
 */

/**
 * @param {SignedInAdmin} credentials The signed-in admin
 * @returns {AuditedAdmin}
 */
const toAuditedAdmin = ({ id, displayName, email }) => ({
  id,
  name: displayName,
  email
})

/**
 * @param {object} params
 * @param {Parameters<typeof toAuditedAdmin>[0]} params.credentials The admin who made the change
 * @param {string} params.staffEmail The Defra ID email added to the list
 */
export function auditCertificateAccessAdded({ credentials, staffEmail }) {
  audit({
    event: {
      category: auditEvents.admin.category,
      action: auditEvents.admin.addCertificateAccess
    },
    context: { user: toAuditedAdmin(credentials), staffEmail }
  })
}

/**
 * @param {object} params
 * @param {Parameters<typeof toAuditedAdmin>[0]} params.credentials The admin who made the change
 * @param {string} params.staffEmail The Defra ID email removed from the list
 */
export function auditCertificateAccessRemoved({ credentials, staffEmail }) {
  audit({
    event: {
      category: auditEvents.admin.category,
      action: auditEvents.admin.removeCertificateAccess
    },
    context: { user: toAuditedAdmin(credentials), staffEmail }
  })
}

/**
 * A change made to the private beta list, and the request behind it.
 * @typedef {object} PrivateBetaUserChange
 * @property {Parameters<typeof toAuditedAdmin>[0]} credentials The admin who made the change
 * @property {string} email The developer's email address added to the list or removed from it
 * @property {string} requestor Name of the person who asked for the change
 * @property {string} jiraTicket Jira ticket of the request
 */

/** @param {PrivateBetaUserChange} change */
export function auditPrivateBetaUserAdded(change) {
  audit({
    event: {
      category: auditEvents.admin.category,
      action: auditEvents.admin.addPrivateBetaUser
    },
    context: {
      user: toAuditedAdmin(change.credentials),
      email: change.email,
      requestor: change.requestor,
      jiraTicket: change.jiraTicket
    }
  })
}

/** @param {PrivateBetaUserChange} change */
export function auditPrivateBetaUserRemoved(change) {
  audit({
    event: {
      category: auditEvents.admin.category,
      action: auditEvents.admin.removePrivateBetaUser
    },
    context: {
      user: toAuditedAdmin(change.credentials),
      email: change.email,
      requestor: change.requestor,
      jiraTicket: change.jiraTicket
    }
  })
}
