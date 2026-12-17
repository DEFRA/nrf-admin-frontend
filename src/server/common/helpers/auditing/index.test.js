import { vi } from 'vitest'
import { audit } from '@defra/cdp-auditing'

import { signedInStaff } from '#/test-utils/fixtures/base-prices.js'
import {
  auditCertificateAccessAdded,
  auditCertificateAccessRemoved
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
