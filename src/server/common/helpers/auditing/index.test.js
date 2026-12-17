import { vi } from 'vitest'
import { audit } from '@defra/cdp-auditing'

import { signedInStaff } from '#/test-utils/fixtures/base-prices.js'
import {
  auditedSignedInStaff,
  newerPrivateBetaUser,
  privateBetaUserAuditActions
} from '#/test-utils/fixtures/private-beta-users.js'
import {
  auditCertificateAccessAdded,
  auditCertificateAccessRemoved,
  auditPrivateBetaUserAdded,
  auditPrivateBetaUserRemoved
} from './index.js'

vi.mock('@defra/cdp-auditing', () => ({ audit: vi.fn() }))

const { id, displayName, email } = signedInStaff.credentials
const staffEmail = 'sam.staff@defra.gov.uk'

describe('certificate access audit events', () => {
  it.each([
    ['added', auditCertificateAccessAdded, 'add-certificate-access'],
    ['removed', auditCertificateAccessRemoved, 'remove-certificate-access']
  ])('records who %s the email and which email', (_name, record, action) => {
    record({ credentials: signedInStaff.credentials, staffEmail })

    expect(audit).toHaveBeenCalledWith({
      event: { category: 'admin', action },
      context: { user: { id, name: displayName, email }, staffEmail }
    })
  })
})

describe('private beta user audit events', () => {
  const change = {
    credentials: signedInStaff.credentials,
    email: newerPrivateBetaUser.email,
    requestor: newerPrivateBetaUser.requestor,
    jiraTicket: newerPrivateBetaUser.jiraTicket
  }

  it.each([
    ['added', auditPrivateBetaUserAdded, privateBetaUserAuditActions.added],
    [
      'removed',
      auditPrivateBetaUserRemoved,
      privateBetaUserAuditActions.removed
    ]
  ])(
    'records who %s the user, their name and email address, the user and the request behind the change',
    (_name, record, action) => {
      record(change)

      const { credentials, ...details } = change
      expect(audit).toHaveBeenCalledWith({
        event: { category: 'admin', action },
        context: { user: auditedSignedInStaff, ...details }
      })
    }
  )
})
