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
 * @param {{ id: string, displayName: string, email: string }} credentials The signed-in admin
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
